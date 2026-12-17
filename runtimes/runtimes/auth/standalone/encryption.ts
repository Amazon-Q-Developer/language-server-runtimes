import { Readable } from 'stream'
import { CompactEncrypt, compactDecrypt, errors } from 'jose'
import {
    AwsErrorCodes,
    AwsResponseError,
    GetIamCredentialParams,
    GetIamCredentialResult,
    GetMfaCodeResult,
    GetSsoTokenResult,
    IamCredentials,
    ListProfilesResult,
    Profile,
    UpdateProfileParams,
} from '../../../protocol'
import { Logging } from '../../../server-interface/logging'

// Every profile setting, classified as a secret, which crosses the client boundary encrypted, or as a plain value. The
// type makes a setting added to Profile['settings'] a compile error until it is classified here.
const PROFILE_SETTING_KINDS: Record<keyof NonNullable<Profile['settings']>, 'secret' | 'plain'> = {
    region: 'plain',
    sso_session: 'plain',
    aws_access_key_id: 'secret',
    aws_secret_access_key: 'secret',
    aws_session_token: 'secret',
    role_arn: 'plain',
    role_session_name: 'plain',
    credential_process: 'plain',
    credential_source: 'plain',
    source_profile: 'plain',
    mfa_serial: 'plain',
    external_id: 'plain',
    credential_cache: 'plain',
    credential_cache_location: 'plain',
}

// Profile settings that hold IAM credentials, matched case-insensitively
const SECRET_PROFILE_SETTINGS: readonly string[] = Object.entries(PROFILE_SETTING_KINDS)
    .filter(([, kind]) => kind === 'secret')
    .map(([name]) => name)

// IAM credentials that a client can send in getIamCredential options
const SECRET_CREDENTIAL_OVERRIDE_FIELDS = ['accessKeyId', 'secretAccessKey', 'sessionToken'] as const

type WarnLogger = Pick<Logging, 'warn'>

export function shouldWaitForEncryptionKey(): boolean {
    return process.argv.some(arg => arg === '--set-credentials-encryption-key')
}

export type CredentialsEncoding = 'JWT'

/**
 * Runtimes expect destinations to provide this payload as part of the startup sequence
 * if encrypted credentials are required
 */
export type EncryptionInitialization = {
    /**
     * The version of this payload.
     * If the property is set to a value that the server has not implemented, or
     * does not support, a fatal exception is thrown.
     */
    version: string
    /**
     * Indicates how credentials tokens will be encoded for this session.
     */
    mode: CredentialsEncoding
    /**
     * Base64 encoding of the encryption key to be used for the duration of this session.
     */
    key: string
}

export function validateEncryptionDetails(encryptionDetails: EncryptionInitialization) {
    if (encryptionDetails.version !== '1.0') {
        throw new Error(`Unsupported initialization version: ${encryptionDetails.version}`)
    }

    if (!encryptionDetails.key) {
        throw new Error(`Encryption key is missing`)
    }

    if (encryptionDetails.mode !== 'JWT') {
        throw new Error(`Unsupported encoding mode: ${encryptionDetails.mode}`)
    }
}

/**
 * Read from the given stream, stopping after the first newline (\n).
 * Return the string consumed from the stream.
 */
export function readEncryptionDetails(stream: Readable): Promise<EncryptionInitialization> {
    return new Promise<EncryptionInitialization>((resolve, reject) => {
        let buffer = Buffer.alloc(0)
        const TIMEOUT_INTERVAL_MS = 5000

        const timer: NodeJS.Timeout = setTimeout(() => {
            clearTimer()
            stream.removeListener('readable', onStreamIsReadable)
            reject(`Encryption details followed by newline must be sent during first ${TIMEOUT_INTERVAL_MS}ms`)
        }, TIMEOUT_INTERVAL_MS)

        const clearTimer = () => {
            if (timer) {
                clearTimeout(timer)
            }
        }

        // Fires when the stream has contents that can be read
        const onStreamIsReadable = () => {
            let byteRead
            while ((byteRead = stream.read(1)) !== null) {
                if (byteRead.toString('utf-8') == '\n') {
                    clearTimer()
                    // Stop reading this stream, we have read a line from it
                    stream.removeListener('readable', onStreamIsReadable)
                    try {
                        resolve(JSON.parse(buffer.toString('utf-8')) as EncryptionInitialization)
                    } catch (error) {
                        reject(error)
                    }
                    break
                } else {
                    buffer = Buffer.concat([buffer, byteRead])
                }
            }
        }

        stream.on('readable', onStreamIsReadable)
    })
}

/**
 * Encrypt an object with the provided key
 */
export function encryptObjectWithKey(request: Object, key: string, alg?: string, enc?: string): Promise<string> {
    const payload = new TextEncoder().encode(JSON.stringify(request))
    const keyBuffer = Buffer.from(key, 'base64')
    return new CompactEncrypt(payload)
        .setProtectedHeader({ alg: alg ?? 'dir', enc: enc ?? 'A256GCM' })
        .encrypt(keyBuffer)
}

/**
 * Encrypts the SSO access tokens inside the result object with the provided key
 */
export async function encryptSsoResultWithKey(request: GetSsoTokenResult, key: string): Promise<GetSsoTokenResult> {
    if (request.ssoToken.accessToken) {
        request.ssoToken.accessToken = await encryptObjectWithKey(request.ssoToken.accessToken, key)
    }
    if (request.updateCredentialsParams.data && !request.updateCredentialsParams.encrypted) {
        request.updateCredentialsParams.data = await encryptObjectWithKey(
            // decodeCredentialsRequestToken expects nested 'data' fields
            { data: request.updateCredentialsParams.data },
            key
        )
        request.updateCredentialsParams.encrypted = true
    }
    return request
}

/**
 * Encrypts the IAM credentials inside the result object with the provided key
 */
export async function encryptIamResultWithKey(
    request: GetIamCredentialResult,
    key: string
): Promise<GetIamCredentialResult> {
    request.credential.credentials = {
        accessKeyId: await encryptObjectWithKey(request.credential.credentials.accessKeyId, key),
        secretAccessKey: await encryptObjectWithKey(request.credential.credentials.secretAccessKey, key),
        ...(request.credential.credentials.sessionToken
            ? { sessionToken: await encryptObjectWithKey(request.credential.credentials.sessionToken, key) }
            : {}),
    }
    if (!request.updateCredentialsParams.encrypted) {
        request.updateCredentialsParams.data = await encryptObjectWithKey(
            { data: request.updateCredentialsParams.data },
            key
        )
        request.updateCredentialsParams.encrypted = true
    }
    return request
}

/**
 * Decrypt a JWE made by encryptObjectWithKey. Only the session algorithms are accepted.
 */
export async function decryptObjectWithKey(jwe: string, key: string): Promise<unknown> {
    const { plaintext } = await compactDecrypt(jwe, Buffer.from(key, 'base64'), {
        keyManagementAlgorithms: ['dir'],
        contentEncryptionAlgorithms: ['A256GCM'],
    })
    return JSON.parse(new TextDecoder().decode(plaintext))
}

// null, undefined and '' carry no secret (updateProfile uses them to delete a setting)
function isUnset(value: unknown): value is null | undefined | '' {
    return value === undefined || value === null || value === ''
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    if (typeof value !== 'object' || value === null) {
        return false
    }
    const prototype = Object.getPrototypeOf(value)
    return prototype === Object.prototype || prototype === null
}

export function encryptionRequiredError(message: string): AwsResponseError {
    return new AwsResponseError(message, { awsErrorCode: AwsErrorCodes.E_ENCRYPTION_REQUIRED })
}

// Names of the settings that hold IAM credentials and have a value
function secretSettingNames(settings: Record<string, unknown>): string[] {
    return Object.keys(settings).filter(
        name => SECRET_PROFILE_SETTINGS.includes(name.toLowerCase()) && !isUnset(settings[name])
    )
}

/**
 * Decrypt a secret string sent by the client, which must be a JWE of the string made with the session key
 */
async function decryptSecretWithKey(
    value: unknown,
    key: string,
    description: string,
    logging: WarnLogger | undefined
): Promise<string> {
    if (typeof value !== 'string' || !isMessageJWEEncrypted(value, 'dir', 'A256GCM')) {
        throw encryptionRequiredError(`${description} must be encrypted`)
    }

    let decrypted: unknown
    let cause: string | undefined
    try {
        decrypted = await decryptObjectWithKey(value, key)
        if (typeof decrypted !== 'string') {
            cause = 'payload is not a string'
        }
    } catch (error) {
        // A jose error can quote the JWE header, which anyone can write, and a JSON error can quote the decrypted
        // value, so only a code is logged
        cause =
            error instanceof errors.JOSEError
                ? error.code
                : error instanceof SyntaxError
                  ? 'payload is not JSON'
                  : 'unknown error'
    }

    if (cause !== undefined) {
        try {
            logging?.warn(`Runtime: ${description} could not be decrypted (${cause})`)
        } catch {
            // Logging must not change the error.
        }
        throw encryptionRequiredError(`${description} could not be decrypted`)
    }
    return decrypted as string
}

/**
 * Encrypts the IAM credentials in the profile settings of the result with the provided key.
 * Throws E_ENCRYPTION_REQUIRED if the profiles or their settings have a shape that it cannot encrypt.
 */
export async function encryptListProfilesResultWithKey(
    result: ListProfilesResult,
    key: string
): Promise<ListProfilesResult> {
    if (result.profiles === undefined || result.profiles === null) {
        return result
    }
    if (!Array.isArray(result.profiles)) {
        throw encryptionRequiredError('Profiles must be an array')
    }

    const profiles = await Promise.all(
        result.profiles.map(async profile => {
            if (!isPlainObject(profile)) {
                throw encryptionRequiredError('Profile must be an object')
            }
            const settings: unknown = profile.settings
            if (settings === undefined || settings === null) {
                return profile
            }
            if (!isPlainObject(settings)) {
                throw encryptionRequiredError('Profile settings must be an object')
            }

            const names = secretSettingNames(settings)
            if (names.length === 0) {
                return profile
            }
            const encryptedSettings = { ...settings }
            for (const name of names) {
                encryptedSettings[name] = await encryptObjectWithKey(settings[name] as Object, key)
            }
            return { ...profile, settings: encryptedSettings as Profile['settings'] }
        })
    )
    return { ...result, profiles }
}

/**
 * Decrypts the IAM credentials in the profile settings of the params with the provided key.
 * Throws E_ENCRYPTION_REQUIRED if one of them is not a JWE of a string made with the key, or if the settings are not
 * a plain object. Logs the cause, never the value, when one cannot be decrypted.
 */
export async function decryptUpdateProfileParamsWithKey(
    params: UpdateProfileParams,
    key: string,
    logging?: WarnLogger
): Promise<UpdateProfileParams> {
    const settings: unknown = params?.profile?.settings
    if (settings === undefined || settings === null) {
        return params
    }
    if (!isPlainObject(settings)) {
        throw encryptionRequiredError('Profile settings must be an object')
    }

    const names = secretSettingNames(settings)
    if (names.length === 0) {
        return params
    }
    const decryptedSettings = { ...settings }
    for (const name of names) {
        decryptedSettings[name] = await decryptSecretWithKey(settings[name], key, `Profile setting ${name}`, logging)
    }
    return { ...params, profile: { ...params.profile, settings: decryptedSettings as Profile['settings'] } }
}

/**
 * Decrypts the IAM credentials in the credential override of the params with the provided key.
 * Throws E_ENCRYPTION_REQUIRED if one of them is not a JWE of a string made with the key, or if the options or the
 * credential override are not a plain object. Logs the cause, never the value, when one cannot be decrypted.
 */
export async function decryptGetIamCredentialParamsWithKey(
    params: GetIamCredentialParams,
    key: string,
    logging?: WarnLogger
): Promise<GetIamCredentialParams> {
    const options: unknown = params?.options
    if (options === undefined || options === null) {
        return params
    }
    if (!isPlainObject(options)) {
        throw encryptionRequiredError('Options must be an object')
    }
    const override = options.credentialOverride
    if (override === undefined || override === null) {
        return params
    }
    if (!isPlainObject(override)) {
        throw encryptionRequiredError('Credential override must be an object')
    }
    if (SECRET_CREDENTIAL_OVERRIDE_FIELDS.every(name => isUnset(override[name]))) {
        return params
    }

    const decryptedOverride = { ...override }
    for (const name of SECRET_CREDENTIAL_OVERRIDE_FIELDS) {
        const value = override[name]
        if (!isUnset(value)) {
            decryptedOverride[name] = await decryptSecretWithKey(value, key, `Credential override ${name}`, logging)
        }
    }
    return { ...params, options: { ...params.options, credentialOverride: decryptedOverride as IamCredentials } }
}

/**
 * Decrypts the MFA code in the result with the provided key.
 * Throws E_ENCRYPTION_REQUIRED if the code is not a JWE of a string made with the key, or if the result is not a plain
 * object. Logs the cause, never the value, when the code cannot be decrypted.
 */
export async function decryptMfaCodeResultWithKey(
    result: GetMfaCodeResult,
    key: string,
    logging?: WarnLogger
): Promise<GetMfaCodeResult> {
    if (!isPlainObject(result)) {
        throw encryptionRequiredError('MFA code result must be an object')
    }
    if (isUnset(result.code)) {
        return result
    }
    return { ...result, code: await decryptSecretWithKey(result.code, key, 'MFA code', logging) }
}

/**
 * Check if a message is an encrypted JWE message with the provided key management algorithm and encoding
 * As per RFC-7516:
 *  When using the JWE Compact Serialization, the
 *  JWE Protected Header, the JWE Encrypted Key, the JWE
 *  Initialization Vector, the JWE Ciphertext, and the JWE
 *  Authentication Tag are represented as base64url-encoded values
 *  in that order, with each value being separated from the next by
 *  a single period ('.') character, resulting in exactly four
 *  delimiting period characters being used
 * This function checks if the payload is separated by 4 periods and
 * Decodes the protected header and verifies that it contains the given key management and content encryption algorithms
 */
export function isMessageJWEEncrypted(message: string, algorithm: string, encoding: string) {
    // Check if the message has five parts separated by periods
    const parts = message.split('.')
    if (parts.length !== 5) {
        return false
    }

    try {
        // Decode the protected header (first part of the message)
        const protectedHeader = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf-8'))

        // Check if the header contains the expected fields
        if (
            protectedHeader.alg &&
            protectedHeader.enc &&
            protectedHeader.alg == algorithm &&
            protectedHeader.enc == encoding
        ) {
            return true
        }
    } catch (e) {
        return false
    }

    return false
}
