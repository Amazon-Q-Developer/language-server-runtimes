import sinon, { stubInterface } from 'ts-sinon'
import assert from 'assert'
import { randomBytes } from 'crypto'
import * as vscodeLanguageServer from 'vscode-languageserver/node'
import { RuntimeProps } from './runtime'
import { standalone } from './standalone'
import * as lspRouterModule from './lsp/router/lspRouter'
import { LspServer } from './lsp/router/lspServer'
import { Features } from '../server-interface/server'
import * as authEncryptionModule from './auth/standalone/encryption'
import * as authModule from './auth/auth'
import * as encryptedChatModule from './chat/encryptedChat'
import {
    AwsErrorCodes,
    AwsResponseError,
    CancellationToken,
    CredentialsProvider,
    getIamCredentialRequestType,
    ListProfilesResult,
    listProfilesRequestType,
    Profile,
    ProfileKind,
    UpdateProfileParams,
    updateProfileRequestType,
} from '../server-interface'

describe('standalone IdentityManagement secrets', () => {
    const key = randomBytes(32).toString('base64')
    const token = stubInterface<CancellationToken>()
    const iamProfile = (settings: NonNullable<Profile['settings']>): Profile => ({
        kinds: [ProfileKind.IamCredentialsProfile],
        name: 'iam',
        settings,
    })
    const isEncryptionRequiredError = (error: unknown) =>
        error instanceof AwsResponseError && error.data?.awsErrorCode === AwsErrorCodes.E_ENCRYPTION_REQUIRED

    let stubServer: sinon.SinonStub
    let stubConnection: sinon.SinonStubbedInstance<vscodeLanguageServer.Connection> & vscodeLanguageServer.Connection
    let initialCrashListeners: NodeJS.UncaughtExceptionListener[]

    beforeEach(() => {
        initialCrashListeners = process.listeners('uncaughtExceptionMonitor')
        stubServer = sinon.stub()
        stubConnection = stubInterface<vscodeLanguageServer.Connection>()
        stubConnection.console = stubInterface<vscodeLanguageServer.RemoteConsole>()
        stubConnection.telemetry = stubInterface<vscodeLanguageServer.Telemetry>()
        sinon.stub(vscodeLanguageServer, 'createConnection').returns(stubConnection)

        const lspRouterStub = stubInterface<lspRouterModule.LspRouter>()
        lspRouterStub.servers = stubInterface<LspServer[]>()
        sinon.stub(lspRouterModule, 'LspRouter').returns(lspRouterStub)

        const authStub = stubInterface<authModule.Auth>()
        authStub.getCredentialsProvider.returns(stubInterface<CredentialsProvider>())
        sinon.stub(authModule, 'Auth').returns(authStub)
    })

    afterEach(() => {
        sinon.restore()
        // Each standalone() call registers a crash-monitor listener; remove ours so repeated calls stay under MaxListeners.
        for (const listener of process.listeners('uncaughtExceptionMonitor')) {
            if (!initialCrashListeners.includes(listener)) process.removeListener('uncaughtExceptionMonitor', listener)
        }
    })

    async function startRuntime(encryptionKey?: string): Promise<Features> {
        sinon.stub(authEncryptionModule, 'shouldWaitForEncryptionKey').returns(!!encryptionKey)
        if (encryptionKey) {
            sinon
                .stub(authEncryptionModule, 'readEncryptionDetails')
                .resolves({ version: '1.0', mode: 'JWT', key: encryptionKey })
            sinon.stub(encryptedChatModule, 'EncryptedChat').returns(stubInterface<encryptedChatModule.EncryptedChat>())
        }
        const props: RuntimeProps = { version: '0.1.0', servers: [stubServer], name: 'Test' }

        standalone(props)
        // An encrypted runtime starts its servers after it has read the encryption details
        await new Promise(resolve => setImmediate(resolve))
        return stubServer.getCall(0).args[0]
    }

    function getRequestHandler(method: string): (params: unknown, token: CancellationToken) => Promise<any> {
        const call = (stubConnection.onRequest as sinon.SinonStub)
            .getCalls()
            .find(c => (c.args[0] as { method?: string })?.method === method)
        assert.ok(call, `no handler registered for ${method}`)
        return call.args[1]
    }

    describe('with encryption', () => {
        let features: Features

        beforeEach(async () => {
            features = await startRuntime(key)
        })

        it('encrypts IAM credentials in listProfiles results', async () => {
            const result: ListProfilesResult = {
                profiles: [iamProfile({ region: 'us-west-2', aws_secret_access_key: 'secret-access-key' })],
                ssoSessions: [],
            }
            features.identityManagement.onListProfiles(async () => result)

            const response = await getRequestHandler(listProfilesRequestType.method)({}, token)

            const encrypted = response.profiles[0].settings.aws_secret_access_key
            assert.ok(authEncryptionModule.isMessageJWEEncrypted(encrypted, 'dir', 'A256GCM'))
            assert.strictEqual(await authEncryptionModule.decryptObjectWithKey(encrypted, key), 'secret-access-key')
            assert.strictEqual(response.profiles[0].settings.region, 'us-west-2')
        })

        it('decrypts IAM credentials in updateProfile params before calling the handler', async () => {
            const handler = sinon.stub().resolves({})
            features.identityManagement.onUpdateProfile(handler)

            await getRequestHandler(updateProfileRequestType.method)(
                {
                    profile: iamProfile({
                        aws_access_key_id: await authEncryptionModule.encryptObjectWithKey('access-key-id', key),
                        aws_secret_access_key: await authEncryptionModule.encryptObjectWithKey(
                            'secret-access-key',
                            key
                        ),
                    }),
                },
                token
            )

            sinon.assert.calledOnceWithExactly(
                handler,
                {
                    profile: iamProfile({
                        aws_access_key_id: 'access-key-id',
                        aws_secret_access_key: 'secret-access-key',
                    }),
                },
                token
            )
        })

        it('rejects plaintext IAM credentials in updateProfile params', async () => {
            const handler = sinon.stub().resolves({})
            features.identityManagement.onUpdateProfile(handler)

            await assert.rejects(
                getRequestHandler(updateProfileRequestType.method)(
                    { profile: iamProfile({ aws_secret_access_key: 'secret-access-key' }) },
                    token
                ),
                isEncryptionRequiredError
            )
            sinon.assert.notCalled(handler)
        })

        it('passes updateProfile params without IAM credentials to the handler', async () => {
            const handler = sinon.stub().resolves({})
            features.identityManagement.onUpdateProfile(handler)
            const params: UpdateProfileParams = {
                profile: {
                    kinds: [ProfileKind.SsoTokenProfile],
                    name: 'sso',
                    settings: { region: 'us-west-2', sso_session: 'session' },
                },
                ssoSession: { name: 'session', settings: { sso_region: 'us-east-1', sso_start_url: 'https://start' } },
            }

            await getRequestHandler(updateProfileRequestType.method)(params, token)

            sinon.assert.calledOnceWithExactly(handler, params, token)
        })

        it('decrypts the MFA code returned by the client', async () => {
            ;(stubConnection.sendRequest as sinon.SinonStub).resolves({
                code: await authEncryptionModule.encryptObjectWithKey('123456', key),
                mfaSerial: 'serial',
            })

            const result = await features.identityManagement.sendGetMfaCode({ profileName: 'iam' })

            assert.deepStrictEqual(result, { code: '123456', mfaSerial: 'serial' })
        })

        it('rejects a plaintext MFA code returned by the client', async () => {
            ;(stubConnection.sendRequest as sinon.SinonStub).resolves({ code: '123456', mfaSerial: 'serial' })

            await assert.rejects(
                features.identityManagement.sendGetMfaCode({ profileName: 'iam' }),
                isEncryptionRequiredError
            )
        })

        it('rejects an MFA result from the client that is not an object', async () => {
            ;(stubConnection.sendRequest as sinon.SinonStub).resolves('123456')

            await assert.rejects(
                features.identityManagement.sendGetMfaCode({ profileName: 'iam' }),
                isEncryptionRequiredError
            )
        })

        it('returns a null MFA result from the client as it is', async () => {
            ;(stubConnection.sendRequest as sinon.SinonStub).resolves(null)

            assert.strictEqual(await features.identityManagement.sendGetMfaCode({ profileName: 'iam' }), null)
        })

        it('returns a null listProfiles result as it is', async () => {
            features.identityManagement.onListProfiles(async () => null)

            assert.strictEqual(await getRequestHandler(listProfilesRequestType.method)({}, token), null)
        })

        it('passes an error returned by the listProfiles handler to the caller', async () => {
            const error = new AwsResponseError('Cannot read', {
                awsErrorCode: AwsErrorCodes.E_CANNOT_READ_SHARED_CONFIG,
            })
            // A handler may return its error instead of throwing it
            features.identityManagement.onListProfiles(async () => error as unknown as ListProfilesResult)

            assert.strictEqual(await getRequestHandler(listProfilesRequestType.method)({}, token), error)
        })

        it('passes an error thrown by the listProfiles handler to the caller', async () => {
            const error = new AwsResponseError('Cannot read', {
                awsErrorCode: AwsErrorCodes.E_CANNOT_READ_SHARED_CONFIG,
            })
            features.identityManagement.onListProfiles(async () => {
                throw error
            })

            await assert.rejects(
                getRequestHandler(listProfilesRequestType.method)({}, token),
                (e: unknown) => e === error
            )
        })

        it('rejects a listProfiles result whose profiles are not an array', async () => {
            features.identityManagement.onListProfiles(
                async () =>
                    ({
                        profiles: { iam: iamProfile({ aws_secret_access_key: 'secret-access-key' }) },
                        ssoSessions: [],
                    }) as unknown as ListProfilesResult
            )

            await assert.rejects(
                getRequestHandler(listProfilesRequestType.method)({}, token),
                isEncryptionRequiredError
            )
        })

        it('decrypts the credential override in getIamCredential params before calling the handler', async () => {
            const handler = sinon.stub().resolves(null)
            features.identityManagement.onGetIamCredential(handler)

            await getRequestHandler(getIamCredentialRequestType.method)(
                {
                    profileName: 'iam',
                    options: {
                        credentialOverride: {
                            accessKeyId: await authEncryptionModule.encryptObjectWithKey('access-key-id', key),
                            secretAccessKey: await authEncryptionModule.encryptObjectWithKey('secret-access-key', key),
                        },
                    },
                },
                token
            )

            sinon.assert.calledOnceWithExactly(
                handler,
                {
                    profileName: 'iam',
                    options: {
                        credentialOverride: { accessKeyId: 'access-key-id', secretAccessKey: 'secret-access-key' },
                    },
                },
                token
            )
        })

        it('rejects a plaintext credential override in getIamCredential params', async () => {
            const handler = sinon.stub().resolves(null)
            features.identityManagement.onGetIamCredential(handler)

            await assert.rejects(
                getRequestHandler(getIamCredentialRequestType.method)(
                    {
                        profileName: 'iam',
                        options: { credentialOverride: { accessKeyId: 'access-key-id', secretAccessKey: 'secret' } },
                    },
                    token
                ),
                isEncryptionRequiredError
            )
            sinon.assert.notCalled(handler)
        })

        it('logs why a secret could not be decrypted, without the secret', async () => {
            const otherKey = randomBytes(32).toString('base64')
            const wrongKeySecret = await authEncryptionModule.encryptObjectWithKey('secret-access-key', otherKey)
            const warn = sinon.stub(features.logging, 'warn')
            features.identityManagement.onUpdateProfile(sinon.stub().resolves({}))
            features.identityManagement.onGetIamCredential(sinon.stub().resolves(null))
            ;(stubConnection.sendRequest as sinon.SinonStub).resolves({ code: wrongKeySecret, mfaSerial: 'serial' })

            await assert.rejects(
                getRequestHandler(updateProfileRequestType.method)(
                    { profile: iamProfile({ aws_secret_access_key: wrongKeySecret }) },
                    token
                ),
                isEncryptionRequiredError
            )
            await assert.rejects(
                getRequestHandler(getIamCredentialRequestType.method)(
                    {
                        profileName: 'iam',
                        options: { credentialOverride: { accessKeyId: wrongKeySecret, secretAccessKey: '' } },
                    },
                    token
                ),
                isEncryptionRequiredError
            )
            await assert.rejects(
                features.identityManagement.sendGetMfaCode({ profileName: 'iam' }),
                isEncryptionRequiredError
            )

            assert.deepStrictEqual(
                warn.getCalls().map(call => call.args[0]),
                [
                    'Runtime: Profile setting aws_secret_access_key could not be decrypted (ERR_JWE_DECRYPTION_FAILED)',
                    'Runtime: Credential override accessKeyId could not be decrypted (ERR_JWE_DECRYPTION_FAILED)',
                    'Runtime: MFA code could not be decrypted (ERR_JWE_DECRYPTION_FAILED)',
                ]
            )
        })
    })

    describe('without encryption', () => {
        let features: Features

        beforeEach(async () => {
            features = await startRuntime()
        })

        it('returns listProfiles results unchanged', async () => {
            const result: ListProfilesResult = {
                profiles: [iamProfile({ aws_secret_access_key: 'secret-access-key' })],
                ssoSessions: [],
            }
            features.identityManagement.onListProfiles(async () => result)

            assert.strictEqual(await getRequestHandler(listProfilesRequestType.method)({}, token), result)
        })

        it('passes updateProfile params to the handler unchanged', async () => {
            const handler = sinon.stub().resolves({})
            features.identityManagement.onUpdateProfile(handler)
            const params = { profile: iamProfile({ aws_secret_access_key: 'secret-access-key' }) }

            await getRequestHandler(updateProfileRequestType.method)(params, token)

            sinon.assert.calledOnceWithExactly(handler, params, token)
        })

        it('returns the MFA code from the client unchanged', async () => {
            const result = { code: '123456', mfaSerial: 'serial' }
            ;(stubConnection.sendRequest as sinon.SinonStub).resolves(result)

            assert.strictEqual(await features.identityManagement.sendGetMfaCode({ profileName: 'iam' }), result)
        })

        it('passes getIamCredential params to the handler unchanged', async () => {
            const handler = sinon.stub().resolves(null)
            features.identityManagement.onGetIamCredential(handler)
            const params = {
                profileName: 'iam',
                options: { credentialOverride: { accessKeyId: 'access-key-id', secretAccessKey: 'secret' } },
            }

            await getRequestHandler(getIamCredentialRequestType.method)(params, token)

            sinon.assert.calledOnceWithExactly(handler, params, token)
        })
    })
})
