import { Readable } from 'stream'
import assert from 'assert'
import { randomBytes } from 'crypto'
import { CompactEncrypt } from 'jose'
import {
    decryptGetIamCredentialParamsWithKey,
    decryptMfaCodeResultWithKey,
    decryptObjectWithKey,
    decryptUpdateProfileParamsWithKey,
    encryptListProfilesResultWithKey,
    encryptObjectWithKey,
    EncryptionInitialization,
    isMessageJWEEncrypted,
    readEncryptionDetails,
    shouldWaitForEncryptionKey,
    validateEncryptionDetails,
} from './encryption'
import sinon from 'sinon'
import {
    AwsErrorCodes,
    AwsResponseError,
    GetIamCredentialParams,
    GetMfaCodeResult,
    ListProfilesResult,
    Profile,
    ProfileKind,
    UpdateProfileParams,
} from '../../../protocol'

function createReadableStream(): Readable {
    const stream = new Readable()
    // throws error if not implemented
    stream._read = function () {}
    return stream
}

describe('readEncryptionDetails', () => {
    it('resolves with the parsed encryption details', async () => {
        const request: EncryptionInitialization = {
            version: '1.0',
            mode: 'JWT',
            key: 'encryption_key',
        }

        const stream = createReadableStream()
        stream.push(JSON.stringify(request))
        stream.push('\n')

        const result = await readEncryptionDetails(stream)
        assert.deepEqual(result, request)
    })

    it('rejects if no newline is encountered within the timeout', async () => {
        const clock = sinon.useFakeTimers()
        const stream = createReadableStream()
        const timeoutMs = 5000

        await assert.rejects(async () => {
            const promise = readEncryptionDetails(stream)
            clock.tick(timeoutMs)
            await promise
        }, /Encryption details followed by newline must be sent during first/)

        clock.restore()
    })

    it('rejects if bad JSON is sent', async () => {
        const stream = createReadableStream()

        stream.push('badJSON')
        stream.push('\n')

        await assert.rejects(readEncryptionDetails(stream), /SyntaxError/)
    })
})

describe('validateEncryptionDetails', () => {
    it('does not throw for valid encryption details', () => {
        const validEncryptionDetails: EncryptionInitialization = {
            version: '1.0',
            key: 'secret_key',
            mode: 'JWT',
        }

        assert.doesNotThrow(() => validateEncryptionDetails(validEncryptionDetails))
    })

    it('throws for unsupported initialization version', () => {
        const invalidVersionEncryptionDetails: EncryptionInitialization = {
            version: '2.0', // Unsupported version
            key: 'secret_key',
            mode: 'JWT',
        }

        assert.throws(
            () => validateEncryptionDetails(invalidVersionEncryptionDetails),
            /Unsupported initialization version: 2.0/
        )
    })

    it('throws for missing encryption key', () => {
        const missingKeyEncryptionDetails = {
            version: '1.0',
            // Missing key
            mode: 'JWT',
        }

        assert.throws(
            () => validateEncryptionDetails(missingKeyEncryptionDetails as EncryptionInitialization),
            /Encryption key is missing/
        )
    })

    it('throws for unsupported encoding mode', () => {
        const invalidModeEncryptionDetails = {
            version: '1.0',
            key: 'secret_key',
            mode: 'AES', // Unsupported mode
        }

        assert.throws(
            () => validateEncryptionDetails(invalidModeEncryptionDetails as EncryptionInitialization),
            /Unsupported encoding mode: AES/
        )
    })
})

describe('shouldWaitForEncryptionKey', () => {
    it('should return true when --set-credentials-encryption-key is in process.argv', () => {
        const originalArgv = process.argv
        process.argv = ['--set-credentials-encryption-key']

        assert.strictEqual(shouldWaitForEncryptionKey(), true)

        process.argv = originalArgv
    })

    it('should return false when --set-credentials-encryption-key is not in process.argv', () => {
        const originalArgv = process.argv
        process.argv = ['--some-other-arg']

        assert.strictEqual(shouldWaitForEncryptionKey(), false)

        process.argv = originalArgv
    })
})

describe('isMessageJWEEncrypted', () => {
    it('should return false if the message does not have 5 parts separated by periods', () => {
        const message = 'part1.part2.part3.part4'
        const result = isMessageJWEEncrypted(message, 'alg', 'enc')
        assert.strictEqual(result, false)
    })

    it('should return false if the protected header is not valid base64url', () => {
        const message = 'invalid..part2.part3.part4.part5'
        const result = isMessageJWEEncrypted(message, 'alg', 'enc')
        assert.strictEqual(result, false)
    })

    it('should return false if the protected header is not a valid JSON', () => {
        const message = 'aW52YWxpZA==.part2.part3.part4.part5' // "invalid" in base64url
        const result = isMessageJWEEncrypted(message, 'alg', 'enc')
        assert.strictEqual(result, false)
    })

    it('should return false if the protected header does not contain the expected fields', () => {
        const header = Buffer.from(JSON.stringify({ wrongField: 'value' })).toString('base64url')
        const message = `${header}.part2.part3.part4.part5`
        const result = isMessageJWEEncrypted(message, 'alg', 'enc')
        assert.strictEqual(result, false)
    })

    it('should return false if the protected header contains wrong algorithm', () => {
        const header = Buffer.from(JSON.stringify({ alg: 'wrongAlg', enc: 'enc' })).toString('base64url')
        const message = `${header}.part2.part3.part4.part5`
        const result = isMessageJWEEncrypted(message, 'alg', 'enc')
        assert.strictEqual(result, false)
    })

    it('should return false if the protected header contains wrong encoding', () => {
        const header = Buffer.from(JSON.stringify({ alg: 'alg', enc: 'wrongEnc' })).toString('base64url')
        const message = `${header}.part2.part3.part4.part5`
        const result = isMessageJWEEncrypted(message, 'alg', 'enc')
        assert.strictEqual(result, false)
    })

    it('should return true if the protected header contains the expected algorithm and encoding', () => {
        const header = Buffer.from(JSON.stringify({ alg: 'alg', enc: 'enc' })).toString('base64url')
        const message = `${header}.part2.part3.part4.part5`
        const result = isMessageJWEEncrypted(message, 'alg', 'enc')
        assert.strictEqual(result, true)
    })
})

describe('identity management encryption', () => {
    const key = randomBytes(32).toString('base64')
    const otherKey = randomBytes(32).toString('base64')

    function isEncryptionRequiredError(error: unknown): boolean {
        return error instanceof AwsResponseError && error.data?.awsErrorCode === AwsErrorCodes.E_ENCRYPTION_REQUIRED
    }

    // E_ENCRYPTION_REQUIRED with an error message that does not contain the value
    function isEncryptionRequiredErrorWithout(value: string): (error: unknown) => boolean {
        return error => isEncryptionRequiredError(error) && !(error as Error).message.includes(value)
    }

    // Tokens made with the session key that must not be accepted: other algorithms, and a changed ciphertext
    async function rejectedTokens(value: string): Promise<[string, string][]> {
        const encrypt = (alg: string, enc: string) =>
            new CompactEncrypt(new TextEncoder().encode(JSON.stringify(value)))
                .setProtectedHeader({ alg, enc })
                .encrypt(Buffer.from(key, 'base64'))
        const parts = (await encryptObjectWithKey(value, key)).split('.')
        parts[3] = (parts[3][0] === 'A' ? 'B' : 'A') + parts[3].slice(1)
        return [
            ['A256KW/A256GCM', await encrypt('A256KW', 'A256GCM')],
            ['dir/A128CBC-HS256', await encrypt('dir', 'A128CBC-HS256')],
            ['tampered ciphertext', parts.join('.')],
        ]
    }

    describe('decryptObjectWithKey', () => {
        it('decrypts a value encrypted with encryptObjectWithKey', async () => {
            const jwe = await encryptObjectWithKey('secret', key)

            assert.strictEqual(await decryptObjectWithKey(jwe, key), 'secret')
        })

        it('rejects a value encrypted with another key', async () => {
            const jwe = await encryptObjectWithKey('secret', otherKey)

            await assert.rejects(decryptObjectWithKey(jwe, key))
        })

        it('rejects a value encrypted with the same key but other algorithms', async () => {
            const encrypt = (alg: string, enc: string) =>
                new CompactEncrypt(new TextEncoder().encode('"secret"'))
                    .setProtectedHeader({ alg, enc })
                    .encrypt(Buffer.from(key, 'base64'))

            await assert.rejects(decryptObjectWithKey(await encrypt('A256KW', 'A256GCM'), key), /"alg"/)
            await assert.rejects(decryptObjectWithKey(await encrypt('dir', 'A128CBC-HS256'), key), /"enc"/)
        })
    })

    describe('encryptListProfilesResultWithKey', () => {
        it('encrypts the IAM credentials in profile settings and keeps other settings', async () => {
            const result: ListProfilesResult = {
                profiles: [
                    {
                        kinds: [ProfileKind.IamCredentialsProfile],
                        name: 'iam',
                        settings: {
                            region: 'us-west-2',
                            aws_access_key_id: 'access-key-id',
                            aws_secret_access_key: 'secret-access-key',
                            aws_session_token: 'session-token',
                        },
                    },
                ],
                ssoSessions: [{ name: 'session', settings: { sso_region: 'us-east-1' } }],
            }

            const encrypted = await encryptListProfilesResultWithKey(result, key)

            const settings = encrypted.profiles[0].settings!
            assert.strictEqual(settings.region, 'us-west-2')
            for (const [name, value] of [
                ['aws_access_key_id', 'access-key-id'],
                ['aws_secret_access_key', 'secret-access-key'],
                ['aws_session_token', 'session-token'],
            ] as const) {
                assert.ok(isMessageJWEEncrypted(settings[name]!, 'dir', 'A256GCM'), `${name} is not encrypted`)
                assert.strictEqual(await decryptObjectWithKey(settings[name]!, key), value)
            }
            assert.deepStrictEqual(encrypted.ssoSessions, result.ssoSessions)
            // The handler's result is not modified
            assert.strictEqual(result.profiles[0].settings!.aws_secret_access_key, 'secret-access-key')
        })

        it('leaves profiles without IAM credentials as they are', async () => {
            const ssoProfile = {
                kinds: [ProfileKind.SsoTokenProfile],
                name: 'sso',
                settings: { region: 'us-west-2', sso_session: 'session' },
            }
            const iamProfile = {
                kinds: [ProfileKind.IamCredentialsProfile],
                name: 'iam',
                settings: { aws_access_key_id: 'access-key-id', aws_session_token: '' },
            }

            const encrypted = await encryptListProfilesResultWithKey(
                {
                    profiles: [ssoProfile, { kinds: [ProfileKind.Unknown], name: 'empty' }, iamProfile],
                    ssoSessions: [],
                },
                key
            )

            assert.strictEqual(encrypted.profiles[0], ssoProfile)
            assert.deepStrictEqual(encrypted.profiles[1], { kinds: [ProfileKind.Unknown], name: 'empty' })
            assert.ok(isMessageJWEEncrypted(encrypted.profiles[2].settings!.aws_access_key_id!, 'dir', 'A256GCM'))
            assert.strictEqual(encrypted.profiles[2].settings!.aws_session_token, '')
        })

        it('encrypts IAM credentials whose setting names differ in case', async () => {
            const settings = {
                AWS_SECRET_ACCESS_KEY: 'upper-case-secret',
                Aws_Access_Key_Id: 'mixed-case-id',
                credential_process: 'credential-process',
            }
            const result = {
                profiles: [{ kinds: [ProfileKind.IamCredentialsProfile], name: 'iam', settings }],
                ssoSessions: [],
            } as unknown as ListProfilesResult

            const encrypted = (await encryptListProfilesResultWithKey(result, key)).profiles[0].settings as Record<
                string,
                string
            >

            assert.strictEqual(await decryptObjectWithKey(encrypted.AWS_SECRET_ACCESS_KEY, key), 'upper-case-secret')
            assert.strictEqual(await decryptObjectWithKey(encrypted.Aws_Access_Key_Id, key), 'mixed-case-id')
            assert.strictEqual(encrypted.credential_process, 'credential-process')
        })

        it('rejects profiles that are not an array', async () => {
            const profile = { kinds: [], name: 'iam', settings: { aws_secret_access_key: 'secret-access-key' } }

            for (const profiles of [{ iam: profile }, profile, 'profiles']) {
                await assert.rejects(
                    encryptListProfilesResultWithKey(
                        { profiles, ssoSessions: [] } as unknown as ListProfilesResult,
                        key
                    ),
                    isEncryptionRequiredErrorWithout('secret-access-key')
                )
            }
        })

        it('rejects profiles that are not objects', async () => {
            for (const profile of [null, 'iam', ['iam', { aws_secret_access_key: 'secret-access-key' }]]) {
                await assert.rejects(
                    encryptListProfilesResultWithKey(
                        { profiles: [profile], ssoSessions: [] } as unknown as ListProfilesResult,
                        key
                    ),
                    isEncryptionRequiredError
                )
            }
        })

        it('rejects profile settings that are not objects', async () => {
            for (const settings of ['aws_secret_access_key=secret-access-key', [['aws_secret_access_key', 'secret']]]) {
                await assert.rejects(
                    encryptListProfilesResultWithKey(
                        {
                            profiles: [{ kinds: [], name: 'iam', settings }],
                            ssoSessions: [],
                        } as unknown as ListProfilesResult,
                        key
                    ),
                    isEncryptionRequiredErrorWithout('secret-access-key')
                )
            }
        })

        it('returns a result without profiles, and profiles with null settings, as they are', async () => {
            const withoutProfiles = { ssoSessions: [] } as unknown as ListProfilesResult
            const nullSettings = {
                kinds: [],
                name: 'iam',
                settings: null,
            } as unknown as ListProfilesResult['profiles'][0]

            assert.strictEqual(await encryptListProfilesResultWithKey(withoutProfiles, key), withoutProfiles)
            assert.strictEqual(
                (await encryptListProfilesResultWithKey({ profiles: [nullSettings], ssoSessions: [] }, key))
                    .profiles[0],
                nullSettings
            )
        })
    })

    describe('decryptUpdateProfileParamsWithKey', () => {
        function paramsWithSettings(settings: Record<string, unknown>): UpdateProfileParams {
            return {
                profile: {
                    kinds: [ProfileKind.IamCredentialsProfile],
                    name: 'iam',
                    settings: { region: 'us-west-2', ...settings } as UpdateProfileParams['profile']['settings'],
                },
            }
        }

        it('decrypts encrypted IAM credentials in profile settings', async () => {
            const params = paramsWithSettings({
                aws_access_key_id: await encryptObjectWithKey('access-key-id', key),
                aws_secret_access_key: await encryptObjectWithKey('secret-access-key', key),
                aws_session_token: await encryptObjectWithKey('session-token', key),
            })

            const decrypted = await decryptUpdateProfileParamsWithKey(params, key)

            assert.deepStrictEqual(decrypted.profile.settings, {
                region: 'us-west-2',
                aws_access_key_id: 'access-key-id',
                aws_secret_access_key: 'secret-access-key',
                aws_session_token: 'session-token',
            })
        })

        it('returns params without IAM credentials as they are', async () => {
            const params: UpdateProfileParams = {
                profile: {
                    kinds: [ProfileKind.SsoTokenProfile],
                    name: 'sso',
                    settings: { region: 'us-west-2', sso_session: 'session' },
                },
                ssoSession: { name: 'session', settings: { sso_region: 'us-east-1', sso_start_url: 'https://start' } },
            }

            assert.strictEqual(await decryptUpdateProfileParamsWithKey(params, key), params)
        })

        it('passes settings that delete IAM credentials through', async () => {
            const params = paramsWithSettings({
                aws_access_key_id: null,
                aws_secret_access_key: undefined,
                aws_session_token: '',
            })

            assert.strictEqual(await decryptUpdateProfileParamsWithKey(params, key), params)
        })

        it('rejects plaintext IAM credentials', async () => {
            for (const name of ['aws_access_key_id', 'aws_secret_access_key', 'aws_session_token']) {
                await assert.rejects(
                    decryptUpdateProfileParamsWithKey(paramsWithSettings({ [name]: 'plaintext' }), key),
                    isEncryptionRequiredError,
                    `${name} was accepted in plaintext`
                )
            }
        })

        it('rejects IAM credentials that are not strings', async () => {
            await assert.rejects(
                decryptUpdateProfileParamsWithKey(paramsWithSettings({ aws_secret_access_key: 12345 }), key),
                isEncryptionRequiredError
            )
        })

        it('rejects IAM credentials encrypted with another key', async () => {
            const params = paramsWithSettings({
                aws_secret_access_key: await encryptObjectWithKey('secret-access-key', otherKey),
            })

            await assert.rejects(decryptUpdateProfileParamsWithKey(params, key), isEncryptionRequiredError)
        })

        it('rejects encrypted IAM credentials that do not hold a string', async () => {
            const params = paramsWithSettings({
                aws_secret_access_key: await encryptObjectWithKey({ value: 'secret-access-key' }, key),
            })

            await assert.rejects(decryptUpdateProfileParamsWithKey(params, key), isEncryptionRequiredError)
        })

        it('does not modify the params', async () => {
            const encryptedSecret = await encryptObjectWithKey('secret-access-key', key)
            const params = paramsWithSettings({ aws_secret_access_key: encryptedSecret })

            await decryptUpdateProfileParamsWithKey(params, key)

            assert.strictEqual(params.profile.settings!.aws_secret_access_key, encryptedSecret)
        })

        it('rejects IAM credentials encrypted with other algorithms or a changed ciphertext', async () => {
            for (const [name, token] of await rejectedTokens('secret-access-key')) {
                await assert.rejects(
                    decryptUpdateProfileParamsWithKey(paramsWithSettings({ aws_secret_access_key: token }), key),
                    isEncryptionRequiredError,
                    `${name} was accepted`
                )
            }
        })

        it('decrypts IAM credentials whose setting names differ in case', async () => {
            const params = paramsWithSettings({
                AWS_SECRET_ACCESS_KEY: await encryptObjectWithKey('upper-case-secret', key),
                Aws_Access_Key_Id: await encryptObjectWithKey('mixed-case-id', key),
                credential_process: 'credential-process',
            })

            const decrypted = await decryptUpdateProfileParamsWithKey(params, key)

            assert.deepStrictEqual(decrypted.profile.settings, {
                region: 'us-west-2',
                AWS_SECRET_ACCESS_KEY: 'upper-case-secret',
                Aws_Access_Key_Id: 'mixed-case-id',
                credential_process: 'credential-process',
            })
        })

        it('rejects plaintext IAM credentials whose setting names differ in case', async () => {
            for (const name of ['AWS_SECRET_ACCESS_KEY', 'Aws_Session_Token']) {
                await assert.rejects(
                    decryptUpdateProfileParamsWithKey(paramsWithSettings({ [name]: 'plaintext-secret' }), key),
                    isEncryptionRequiredErrorWithout('plaintext-secret'),
                    `${name} was accepted in plaintext`
                )
            }
        })

        it('rejects profile settings that are not objects', async () => {
            for (const settings of ['aws_secret_access_key=secret-access-key', [['aws_secret_access_key', 'secret']]]) {
                const params = { profile: { kinds: [], name: 'iam', settings } } as unknown as UpdateProfileParams

                await assert.rejects(
                    decryptUpdateProfileParamsWithKey(params, key),
                    isEncryptionRequiredErrorWithout('secret-access-key')
                )
            }
        })

        it('returns params with null settings as they are', async () => {
            const params = { profile: { kinds: [], name: 'iam', settings: null } } as unknown as UpdateProfileParams

            assert.strictEqual(await decryptUpdateProfileParamsWithKey(params, key), params)
        })
    })

    describe('decryptGetIamCredentialParamsWithKey', () => {
        function paramsWithOverride(credentialOverride: unknown): GetIamCredentialParams {
            return {
                profileName: 'iam',
                options: { callStsOnInvalidIamCredential: false, credentialOverride },
            } as GetIamCredentialParams
        }

        it('decrypts encrypted IAM credentials in the credential override', async () => {
            const params = paramsWithOverride({
                accessKeyId: await encryptObjectWithKey('access-key-id', key),
                secretAccessKey: await encryptObjectWithKey('secret-access-key', key),
                sessionToken: await encryptObjectWithKey('session-token', key),
            })

            const decrypted = await decryptGetIamCredentialParamsWithKey(params, key)

            assert.deepStrictEqual(decrypted, {
                profileName: 'iam',
                options: {
                    callStsOnInvalidIamCredential: false,
                    credentialOverride: {
                        accessKeyId: 'access-key-id',
                        secretAccessKey: 'secret-access-key',
                        sessionToken: 'session-token',
                    },
                },
            })
        })

        it('returns params without IAM credentials in the credential override as they are', async () => {
            const cases: GetIamCredentialParams[] = [
                { profileName: 'iam' },
                { profileName: 'iam', options: { callStsOnInvalidIamCredential: false } },
                paramsWithOverride(null),
                paramsWithOverride({ accessKeyId: '', secretAccessKey: null, sessionToken: undefined }),
            ]

            for (const params of cases) {
                assert.strictEqual(await decryptGetIamCredentialParamsWithKey(params, key), params)
            }
        })

        it('rejects plaintext IAM credentials', async () => {
            for (const name of ['accessKeyId', 'secretAccessKey', 'sessionToken']) {
                await assert.rejects(
                    decryptGetIamCredentialParamsWithKey(paramsWithOverride({ [name]: 'plaintext-secret' }), key),
                    isEncryptionRequiredErrorWithout('plaintext-secret'),
                    `${name} was accepted in plaintext`
                )
            }
        })

        it('rejects IAM credentials that are not strings', async () => {
            await assert.rejects(
                decryptGetIamCredentialParamsWithKey(paramsWithOverride({ secretAccessKey: 12345 }), key),
                isEncryptionRequiredError
            )
        })

        it('rejects IAM credentials encrypted with another key, other algorithms or a changed ciphertext', async () => {
            const tokens: [string, string][] = [
                ['another key', await encryptObjectWithKey('secret-access-key', otherKey)],
                ...(await rejectedTokens('secret-access-key')),
            ]
            for (const [name, token] of tokens) {
                await assert.rejects(
                    decryptGetIamCredentialParamsWithKey(paramsWithOverride({ secretAccessKey: token }), key),
                    isEncryptionRequiredError,
                    `${name} was accepted`
                )
            }
        })

        it('rejects options and credential overrides that are not objects', async () => {
            const cases = [
                { profileName: 'iam', options: 'secret-access-key' },
                { profileName: 'iam', options: ['secret-access-key'] },
                paramsWithOverride('secret-access-key'),
                paramsWithOverride(['secret-access-key']),
            ] as unknown as GetIamCredentialParams[]

            for (const params of cases) {
                await assert.rejects(
                    decryptGetIamCredentialParamsWithKey(params, key),
                    isEncryptionRequiredErrorWithout('secret-access-key')
                )
            }
        })

        it('does not modify the params', async () => {
            const encryptedSecret = await encryptObjectWithKey('secret-access-key', key)
            const params = paramsWithOverride({ secretAccessKey: encryptedSecret })

            await decryptGetIamCredentialParamsWithKey(params, key)

            assert.strictEqual(params.options!.credentialOverride!.secretAccessKey, encryptedSecret)
        })
    })

    describe('decryptMfaCodeResultWithKey', () => {
        it('decrypts an encrypted MFA code', async () => {
            const result = await decryptMfaCodeResultWithKey(
                { code: await encryptObjectWithKey('123456', key), mfaSerial: 'serial' },
                key
            )

            assert.deepStrictEqual(result, { code: '123456', mfaSerial: 'serial' })
        })

        it('rejects a plaintext MFA code', async () => {
            await assert.rejects(
                decryptMfaCodeResultWithKey({ code: '123456', mfaSerial: 'serial' }, key),
                isEncryptionRequiredError
            )
            await assert.rejects(
                decryptMfaCodeResultWithKey({ code: 123456 as unknown as string, mfaSerial: 'serial' }, key),
                isEncryptionRequiredError
            )
        })

        it('rejects an MFA code encrypted with another key', async () => {
            await assert.rejects(
                decryptMfaCodeResultWithKey(
                    { code: await encryptObjectWithKey('123456', otherKey), mfaSerial: 'serial' },
                    key
                ),
                isEncryptionRequiredError
            )
        })

        it('returns a result without a code as it is', async () => {
            const result = { code: '', mfaSerial: 'serial' }

            assert.strictEqual(await decryptMfaCodeResultWithKey(result, key), result)
        })

        it('rejects an MFA code encrypted with other algorithms or a changed ciphertext', async () => {
            for (const [name, token] of await rejectedTokens('123456')) {
                await assert.rejects(
                    decryptMfaCodeResultWithKey({ code: token, mfaSerial: 'serial' }, key),
                    isEncryptionRequiredError,
                    `${name} was accepted`
                )
            }
        })

        it('rejects a result that is not an object', async () => {
            for (const result of ['123456', 123456, ['123456']]) {
                await assert.rejects(
                    decryptMfaCodeResultWithKey(result as unknown as GetMfaCodeResult, key),
                    isEncryptionRequiredErrorWithout('123456')
                )
            }
        })
    })

    describe('logging of decryption failures', () => {
        const secret = 'logged-secret-value'
        type Decrypt = (value: unknown, logging?: { warn: (message: string) => void }) => Promise<unknown>
        const decryptors: [string, Decrypt][] = [
            [
                'Profile setting aws_secret_access_key',
                (value, logging) =>
                    decryptUpdateProfileParamsWithKey(
                        {
                            profile: {
                                kinds: [ProfileKind.IamCredentialsProfile],
                                name: 'iam',
                                settings: { aws_secret_access_key: value as string },
                            },
                        },
                        key,
                        logging
                    ),
            ],
            [
                'Credential override secretAccessKey',
                (value, logging) =>
                    decryptGetIamCredentialParamsWithKey(
                        {
                            profileName: 'iam',
                            options: { credentialOverride: { secretAccessKey: value } },
                        } as unknown as GetIamCredentialParams,
                        key,
                        logging
                    ),
            ],
            [
                'MFA code',
                (value, logging) =>
                    decryptMfaCodeResultWithKey({ code: value as string, mfaSerial: 'serial' }, key, logging),
            ],
        ]

        async function encryptBytes(bytes: string, withKey: string): Promise<string> {
            return new CompactEncrypt(new TextEncoder().encode(bytes))
                .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
                .encrypt(Buffer.from(withKey, 'base64'))
        }

        it('logs the cause, never the value, when a secret cannot be decrypted', async () => {
            const changedCiphertext = (await rejectedTokens(secret)).find(([name]) => name.includes('ciphertext'))
            assert.ok(changedCiphertext, 'rejectedTokens has no changed ciphertext')
            const cases: [string, string, string][] = [
                ['another key', await encryptObjectWithKey(secret, otherKey), 'ERR_JWE_DECRYPTION_FAILED'],
                ['a changed ciphertext', changedCiphertext[1], 'ERR_JWE_DECRYPTION_FAILED'],
                [
                    'a payload that is not a string',
                    await encryptObjectWithKey({ secret }, key),
                    'payload is not a string',
                ],
                ['a payload that is not JSON', await encryptBytes(secret, key), 'payload is not JSON'],
            ]
            for (const [description, decrypt] of decryptors) {
                for (const [name, token, cause] of cases) {
                    const warn = sinon.stub()

                    await assert.rejects(decrypt(token, { warn }), isEncryptionRequiredErrorWithout(secret), name)

                    sinon.assert.calledOnceWithExactly(
                        warn,
                        `Runtime: ${description} could not be decrypted (${cause})`
                    )
                }
            }
        })

        it('logs nothing for a value that is not a JWE or that decrypts', async () => {
            for (const [description, decrypt] of decryptors) {
                const warn = sinon.stub()

                await assert.rejects(decrypt(secret, { warn }), isEncryptionRequiredError, description)
                await decrypt(await encryptObjectWithKey(secret, key), { warn })

                sinon.assert.notCalled(warn)
            }
        })

        it('still fails with E_ENCRYPTION_REQUIRED when logging throws', async () => {
            const token = await encryptObjectWithKey(secret, otherKey)
            for (const [description, decrypt] of decryptors) {
                const warn = sinon.stub().throws(new Error('logging failed'))

                await assert.rejects(decrypt(token, { warn }), isEncryptionRequiredError, description)
                await assert.rejects(decrypt(token), isEncryptionRequiredError, description)
            }
        })
    })

    describe('profile setting classification', () => {
        it('encrypts exactly the IAM credential settings among all profile settings', async () => {
            // Every key of Profile['settings']; the type check fails here when a setting is added or removed
            const allSettings: Required<NonNullable<Profile['settings']>> = {
                region: 'region',
                sso_session: 'sso_session',
                aws_access_key_id: 'aws_access_key_id',
                aws_secret_access_key: 'aws_secret_access_key',
                aws_session_token: 'aws_session_token',
                role_arn: 'role_arn',
                role_session_name: 'role_session_name',
                credential_process: 'credential_process',
                credential_source: 'credential_source',
                source_profile: 'source_profile',
                mfa_serial: 'mfa_serial',
                external_id: 'external_id',
                credential_cache: 'credential_cache',
                credential_cache_location: 'credential_cache_location',
            }

            const encrypted = await encryptListProfilesResultWithKey(
                {
                    profiles: [{ kinds: [ProfileKind.IamCredentialsProfile], name: 'all', settings: allSettings }],
                    ssoSessions: [],
                },
                key
            )

            const settings = encrypted.profiles[0].settings as Record<string, string>
            const encryptedNames = Object.keys(settings).filter(name => settings[name] !== name)
            assert.deepStrictEqual(encryptedNames, ['aws_access_key_id', 'aws_secret_access_key', 'aws_session_token'])
            for (const name of encryptedNames) {
                assert.strictEqual(await decryptObjectWithKey(settings[name], key), name)
            }
        })
    })
})
