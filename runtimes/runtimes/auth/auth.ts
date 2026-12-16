import { errors, jwtDecrypt } from 'jose'
import { Connection } from 'vscode-languageserver'
import { CredentialsEncoding, encryptionRequiredError, isMessageJWEEncrypted } from './standalone/encryption'
import {
    UpdateCredentialsParams,
    iamCredentialsUpdateRequestType,
    iamCredentialsDeleteNotificationType,
    bearerCredentialsUpdateRequestType,
    bearerCredentialsDeleteNotificationType,
    getConnectionMetadataRequestType,
} from '../../protocol'
import {
    IamCredentials,
    BearerCredentials,
    ConnectionMetadata,
    Credentials,
    CredentialsType,
    CredentialsProvider,
} from '../../server-interface'
import { LspRouter } from '../lsp/router/lspRouter'
import { OperationalTelemetryProvider, TELEMETRY_SCOPES } from '../operational-telemetry/operational-telemetry'

export const BUILDER_ID_START_URL = 'https://view.awsapps.com/start'

export function isIamCredentials(credentials: Credentials): credentials is IamCredentials {
    const iamCredentials = credentials as IamCredentials
    return iamCredentials?.accessKeyId !== undefined && iamCredentials?.secretAccessKey !== undefined
}

export function isBearerCredentials(credentials: Credentials): credentials is BearerCredentials {
    return (credentials as BearerCredentials)?.token !== undefined
}

export class Auth {
    private iamCredentials: IamCredentials | undefined
    private bearerCredentials: BearerCredentials | undefined
    private atxCredentials: BearerCredentials | undefined
    private credentialsProvider: CredentialsProvider
    private connectionMetadata: ConnectionMetadata | undefined

    private key: Buffer | undefined
    private credentialsEncoding: CredentialsEncoding | undefined
    private lspRouter: LspRouter
    private credentialsDeleteHandler?: (type: CredentialsType) => void
    private credentialsUpdateHandler?: (type: CredentialsType) => void

    constructor(
        private readonly connection: Connection,
        lspRouter: LspRouter,
        key?: string,
        encoding?: CredentialsEncoding
    ) {
        if (key) {
            this.key = Buffer.from(key, 'base64')
            this.credentialsEncoding = encoding
            if (this.key.length !== 32) {
                // A256GCM needs a 256-bit key, so every encrypted credentials update would fail
                this.connection.console.warn(
                    `Runtime: The credentials encryption key is ${this.key.length * 8} bits, not 256 bits`
                )
            }
        }
        this.lspRouter = lspRouter
        this.credentialsProvider = {
            getCredentials: (type: CredentialsType): Credentials | undefined => {
                if (type === 'iam') {
                    return this.iamCredentials
                }
                if (type === 'bearer') {
                    return this.bearerCredentials
                }
                throw new Error(`Unsupported credentials type: ${type}`)
            },

            hasCredentials: (type: CredentialsType): boolean => {
                if (type === 'iam') {
                    return this.iamCredentials !== undefined
                }
                if (type === 'bearer') {
                    return this.bearerCredentials !== undefined
                }
                throw new Error(`Unsupported credentials type: ${type}`)
            },

            getConnectionMetadata: () => {
                return this.connectionMetadata
            },
            getConnectionType: () => {
                const startUrl = this.connectionMetadata?.sso?.startUrl
                if (!startUrl) {
                    return 'none'
                }

                if (startUrl.includes(BUILDER_ID_START_URL)) {
                    return 'builderId'
                }

                // Issuer format:
                // Commercial: https://identitycenter.amazonaws.com/ssoins-...
                // GovCloud: https://identitycenter.us-gov.amazonaws.com/ssoins-...
                // China: https://identitycenter.amazonaws.com.cn/ssoins-...

                // Start URL format:
                //  Commercial: https://d-12345abcde.awsapps.com/start
                //  GovCloud: https://start.us-gov-home.awsapps.com/directory/d-12345abcde
                //  China: https://start.home.awsapps.cn/directory/d-12345abcde
                if (!URL.canParse(startUrl)) {
                    return 'none'
                }
                const host = new URL(startUrl).host

                if (
                    host.endsWith('.amazonaws.com') ||
                    host.endsWith('.awsapps.com') ||
                    host.endsWith('.amazonaws.cn') ||
                    host.endsWith('.awsapps.cn')
                ) {
                    return 'identityCenter'
                }

                return 'external_idp'
            },
            onCredentialsDeleted: (handler: (type: CredentialsType) => void) => {
                this.credentialsDeleteHandler = handler
            },
            onCredentialsUpdated: (handler: (type: CredentialsType) => void) => {
                this.credentialsUpdateHandler = handler
            },
        }

        this.registerLspCredentialsUpdateHandlers()
    }

    public getCredentialsProvider(): CredentialsProvider {
        return this.credentialsProvider
    }

    public getAtxCredentialsProvider(): CredentialsProvider {
        return {
            getCredentials: (type: CredentialsType): Credentials | undefined => {
                if (type === 'bearer') {
                    return this.atxCredentials
                }
                throw new Error(`ATX credentials provider only supports bearer type, got: ${type}`)
            },

            hasCredentials: (type: CredentialsType): boolean => {
                if (type === 'bearer') {
                    return this.atxCredentials !== undefined
                }
                throw new Error(`ATX credentials provider only supports bearer type, got: ${type}`)
            },

            getConnectionMetadata: () => {
                return this.connectionMetadata
            },

            getConnectionType: () => {
                return this.credentialsProvider.getConnectionType()
            },

            onCredentialsDeleted: (handler: (type: CredentialsType) => void) => {
                this.credentialsDeleteHandler = handler
            },
            onCredentialsUpdated: (handler: (type: CredentialsType) => void) => {
                this.credentialsUpdateHandler = handler
            },
        }
    }

    private areValidCredentials(creds: Credentials): boolean {
        return creds && (isIamCredentials(creds) || isBearerCredentials(creds))
    }

    private async registerLspCredentialsUpdateHandlers() {
        this.registerIamCredentialsUpdateHandlers()
        this.registerBearerCredentialsUpdateHandlers()
    }

    private registerIamCredentialsUpdateHandlers(): void {
        this.connection.console.info('Runtime: Registering IAM credentials update handler')

        this.connection.onRequest(iamCredentialsUpdateRequestType, async (request: UpdateCredentialsParams) => {
            const iamCredentials = await this.getRequestCredentials<IamCredentials>(request)

            if (isIamCredentials(iamCredentials)) {
                this.setCredentials(iamCredentials)
                this.connection.console.info('Runtime: Successfully saved IAM credentials')
            } else {
                this.iamCredentials = undefined
                throw new Error('Invalid IAM credentials')
            }
        })

        this.connection.onNotification(iamCredentialsDeleteNotificationType, () => {
            this.iamCredentials = undefined
            this.lspRouter.onCredentialsDeletion('iam')
            this.connection.console.info('Runtime: Deleted IAM credentials')
        })
    }

    private registerBearerCredentialsUpdateHandlers(): void {
        this.connection.console.info('Runtime: Registering bearer credentials update handler')

        this.connection.onRequest(bearerCredentialsUpdateRequestType, async (request: UpdateCredentialsParams) => {
            const bearerCredentials = await this.getRequestCredentials<BearerCredentials>(request)

            if (isBearerCredentials(bearerCredentials)) {
                if ((request as any).credentialkey === 'atx-bearer') {
                    this.connection.console.info('Runtime: Storing alternate credentials in atx-bearer')
                    this.atxCredentials = bearerCredentials
                } else {
                    this.connection.console.info('Runtime: Storing Q credentials in bearer')
                    await this.handleBearerCredentialsMetadata(request.metadata)
                    this.setCredentials(bearerCredentials)
                }
                this.connection.console.info('Runtime: Successfully saved bearer credentials')
            } else {
                this.bearerCredentials = undefined
                this.atxCredentials = undefined
                throw new Error('Invalid bearer credentials')
            }
        })

        this.connection.onNotification(bearerCredentialsDeleteNotificationType, () => {
            this.bearerCredentials = undefined
            this.atxCredentials = undefined
            this.connectionMetadata = undefined
            this.lspRouter.onCredentialsDeletion('bearer')
            this.connection.console.info('Runtime: Deleted bearer credentials')
        })
    }

    private async handleBearerCredentialsMetadata(metadata?: ConnectionMetadata) {
        if (metadata) {
            this.connectionMetadata = metadata
            return
        }
        this.connection.console.warn(
            'Runtime: metadata for bearer token connection was not provided - requesting from client'
        )
        await this.requestConnectionMetadata()
    }

    private setCredentials(creds: Credentials) {
        if (this.areValidCredentials(creds)) {
            if (isIamCredentials(creds)) {
                this.iamCredentials = creds as IamCredentials
                // Prevent modifying credentials by implementors
                Object.freeze(this.iamCredentials)
                this.notifyCredentialsUpdate('iam')
            } else {
                this.bearerCredentials = creds as BearerCredentials
                Object.freeze(this.bearerCredentials)
                this.notifyCredentialsUpdate('bearer')
            }
        }
    }

    /**
     * Announces stored credentials so servers can start dependent work immediately instead of waiting
     * for whatever happens to ask for a service first. Fired after the credentials are readable, and
     * routed to every server the same way deletion is, so more than one server can react.
     */
    private notifyCredentialsUpdate(type: CredentialsType) {
        this.lspRouter.onCredentialsUpdate(type)
    }

    /**
     * Returns the credentials of an update request. With a session key, a request with data must have `encrypted`
     * set to true and data that is a compact JWE with `alg: 'dir'` and `enc: 'A256GCM'`, made with the key. Any other
     * request with data fails with E_ENCRYPTION_REQUIRED before the stored credentials change. A request without data
     * fails as invalid credentials, which clears them: Amazon Q for Eclipse sends one when its token expires.
     */
    private async getRequestCredentials<T>(request: UpdateCredentialsParams): Promise<T> {
        if (!this.key) {
            return request.encrypted ? await this.decodeCredentialsRequestToken<T>(request.data) : (request.data as T)
        }

        if (typeof request !== 'object' || request === null || Array.isArray(request)) {
            this.connection.console.warn('Runtime: Rejected a credentials update request that is not an object')
            throw encryptionRequiredError('Credentials update request must be an object')
        }
        // Read once, so that the values checked are the values used
        const { data, encrypted } = request
        if (data === undefined || data === null) {
            return data as T
        }
        if (encrypted !== true || typeof data !== 'string' || !isMessageJWEEncrypted(data, 'dir', 'A256GCM')) {
            this.connection.console.warn('Runtime: Rejected a credentials update without encrypted: true and a JWE')
            throw encryptionRequiredError('Credentials must be encrypted')
        }
        return await this.decodeCredentialsRequestToken<T>(data)
    }

    private async decodeCredentialsRequestToken<T>(data: UpdateCredentialsParams['data']): Promise<T> {
        this.connection.console.info('Runtime: Decoding encrypted credentials token')
        if (!this.key) {
            throw new Error('No encryption key')
        }

        if (this.credentialsEncoding === 'JWT') {
            this.connection.console.info('Decoding JWT token')
            let result
            try {
                result = await jwtDecrypt(data as string, this.key, {
                    clockTolerance: 60, // Allow up to 60 seconds to account for clock differences
                    contentEncryptionAlgorithms: ['A256GCM'],
                    keyManagementAlgorithms: ['dir'],
                })
            } catch (error) {
                // Claims are checked after decryption, so only a sender with the key gets these errors.
                // The jose error also holds the decrypted claims, so only its message is passed on
                if (error instanceof errors.JWTExpired || error instanceof errors.JWTClaimValidationFailed) {
                    throw new Error(error.message)
                }
                // Other errors can quote the JWE header, which anyone can write, so only the error code is logged
                const code = error instanceof errors.JOSEError ? error.code : 'unknown error'
                this.connection.console.warn(`Runtime: Credentials could not be decrypted (${code})`)
                throw encryptionRequiredError('Credentials could not be decrypted')
            }
            if (!result.payload.data) {
                throw new Error('JWT payload not found')
            }
            return result.payload.data as T
        }
        throw new Error('Encoding mode not implemented')
    }

    private async requestConnectionMetadata() {
        try {
            const connectionMetadata = await this.connection.sendRequest(getConnectionMetadataRequestType)

            this.connectionMetadata = connectionMetadata
            this.connection.console.info('Runtime: Connection metadata updated')
        } catch (error: any) {
            this.connectionMetadata = undefined
            this.connection.console.info(
                `Runtime: Failed to update Connection metadata with error: ${error?.message || 'unknown'}`
            )
            OperationalTelemetryProvider.getTelemetryForScope(TELEMETRY_SCOPES.RUNTIMES).emitEvent({
                errorOrigin: 'caughtError',
                errorType: 'connectionMetadata',
                errorName: error?.name ?? 'unknown',
                errorCode: error?.code ?? '',
            })
        }
    }
}
