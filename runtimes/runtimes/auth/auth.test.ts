import assert from 'assert'
import { randomBytes } from 'node:crypto'
import * as jose from 'jose'
import sinon from 'sinon'
import { Duplex } from 'stream'
import {
    Connection,
    createConnection,
    DidChangeConfigurationParams,
    ExecuteCommandParams,
    InitializedParams,
    InitializeError,
    ServerRequestHandler,
} from 'vscode-languageserver/node'
import { Auth, BUILDER_ID_START_URL } from './auth'
import { encryptObjectWithKey } from './standalone/encryption'
import {
    AwsErrorCodes,
    AwsResponseError,
    InitializeParams,
    InitializeResult,
    LSPErrorCodes,
    ParameterStructures,
    ResponseError,
    UpdateCredentialsParams,
} from '../../protocol'
import { IamCredentials, BearerCredentials, CredentialsType, CredentialsProvider } from '../../server-interface'
import { LspRouter } from '../lsp/router/lspRouter'
import { DidSaveTextDocumentParams, NotificationHandler } from 'vscode-languageserver-protocol'

export const credentialsProtocolMethodNames = {
    iamCredentialsUpdate: 'aws/credentials/iam/update',
    iamCredentialsDelete: 'aws/credentials/iam/delete',
    bearerCredentialsUpdate: 'aws/credentials/token/update',
    bearerCredentialsDelete: 'aws/credentials/token/delete',
    getConnectionMetadata: 'aws/credentials/getConnectionMetadata',
}

class TestStream extends Duplex {
    _write(chunk: string, _encoding: string, done: () => void) {
        this.emit('data', chunk)
        done()
    }

    _read(_size: number) {}
}

const authHandlers = {
    iamUpdateHandler: async (request: UpdateCredentialsParams): Promise<void | Error> => {},
    iamDeleteHandler: () => {},
    bearerUpdateHandler: async (request: UpdateCredentialsParams): Promise<void | Error> => {},
    bearerDeleteHandler: () => {},
}

function clearHandlers() {
    authHandlers.iamUpdateHandler = async (request: UpdateCredentialsParams): Promise<void | Error> => {}
    authHandlers.iamDeleteHandler = () => {}
    authHandlers.bearerUpdateHandler = async (request: UpdateCredentialsParams): Promise<void | Error> => {}
    authHandlers.bearerDeleteHandler = () => {}
}

const serverLspConnectionMock = {
    onRequest: (requestType: any, handler: any) => {
        if (requestType.method === credentialsProtocolMethodNames.iamCredentialsUpdate) {
            authHandlers.iamUpdateHandler = handler
        }
        if (requestType.method === credentialsProtocolMethodNames.bearerCredentialsUpdate) {
            authHandlers.bearerUpdateHandler = handler
        }
    },
    onNotification: (requestType: any, handler: any) => {
        if (requestType.method === credentialsProtocolMethodNames.iamCredentialsDelete) {
            authHandlers.iamDeleteHandler = handler
        }
        if (requestType.method === credentialsProtocolMethodNames.bearerCredentialsDelete) {
            authHandlers.bearerDeleteHandler = handler
        }
    },
    console: {
        info: (str: string) => {
            console.log(str)
        },
        log: (str: string) => {
            console.log(str)
        },
        error: (str: string) => {
            console.log(str)
        },
        warn: (str: string) => {
            console.warn(str)
        },
    },
    workspace: {
        onDidCreateFiles: (handler: any) => {},
        onDidDeleteFiles: (handler: any) => {},
        onDidRenameFiles: (handler: any) => {},
        onDidChangeWorkspaceFolders: (handler: any) => {},
    },
    onDidSaveTextDocument: (handler: NotificationHandler<DidSaveTextDocumentParams>) => {},
    onDidChangeConfiguration: (handler: NotificationHandler<DidChangeConfigurationParams>) => {},
    onExecuteCommand: (handler: ServerRequestHandler<ExecuteCommandParams, any, never, void>) => {},
    onInitialize: (handler: ServerRequestHandler<InitializeParams, InitializeResult, never, InitializeError>) => {},
    onInitialized: (handler: NotificationHandler<InitializedParams>) => {},
} as Connection

const lspRouter = new LspRouter(serverLspConnectionMock, 'name')

const bearerCredentials: BearerCredentials = {
    token: 'testToken',
}
const iamCredentials: IamCredentials = {
    accessKeyId: 'testKey',
    secretAccessKey: 'testSecret',
    sessionToken: 'testSession',
}

const encryptionKey = randomBytes(32)

// JWE of { data } made with the given key, as the clients send it
function encryptCredentials(data: unknown, key: Buffer = encryptionKey, enc: string = 'A256GCM'): Promise<string> {
    return new jose.EncryptJWT({ data } as jose.JWTPayload).setProtectedHeader({ alg: 'dir', enc }).encrypt(key)
}

// JWE of the given claims set, made with the session key
function encryptPayload(payload: jose.JWTPayload): Promise<string> {
    return new jose.EncryptJWT(payload).setProtectedHeader({ alg: 'dir', enc: 'A256GCM' }).encrypt(encryptionKey)
}

// The compact JWE with one of its five parts replaced
function withJwePart(jwe: string, index: number, replace: (part: string) => string): string {
    const parts = jwe.split('.')
    parts[index] = replace(parts[index])
    return parts.join('.')
}

function flipFirstCharacter(text: string): string {
    return (text[0] === 'A' ? 'B' : 'A') + text.slice(1)
}

// A plain Error with the given message and nothing else attached, as the handlers throw for invalid credentials
function isPlainError(message: string) {
    return (error: any) => {
        assert.strictEqual(Object.getPrototypeOf(error), Error.prototype, `Unexpected error: ${error}`)
        assert.strictEqual(error.message, message)
        assert.deepStrictEqual(Object.keys(error), [])
        assert.strictEqual(error.cause, undefined)
        return true
    }
}

// E_ENCRYPTION_REQUIRED with the given message
function isEncryptionRequiredError(message: RegExp) {
    return (error: unknown) => {
        assert(error instanceof AwsResponseError, `Unexpected error: ${error}`)
        assert.strictEqual(error.data?.awsErrorCode, AwsErrorCodes.E_ENCRYPTION_REQUIRED)
        assert.match(error.message, message)
        return true
    }
}

describe('Auth', () => {
    let serverConnection: Connection
    let clientConnection: Connection

    beforeEach(() => {
        const up = new TestStream()
        const down = new TestStream()
        serverConnection = createConnection(up, down)
        clientConnection = createConnection(down, up)
        serverConnection.listen()
        clientConnection.listen()

        clearHandlers()
    })

    it('Handles IAM credentials', async () => {
        const updateRequest: UpdateCredentialsParams = {
            data: iamCredentials,
            encrypted: false,
        }
        const auth = new Auth(serverLspConnectionMock, lspRouter)
        const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

        assert(!credentialsProvider.hasCredentials('iam'))
        await authHandlers.iamUpdateHandler(updateRequest)

        assert(credentialsProvider.hasCredentials('iam'))
        assert.deepEqual(credentialsProvider.getCredentials('iam'), iamCredentials)

        authHandlers.iamDeleteHandler()
        assert(!credentialsProvider.hasCredentials('iam'))
        assert(credentialsProvider.getCredentials('iam') === undefined)
    })

    it('Handles Set Bearer credentials request when parameters sent by position', async () => {
        const updateRequest: UpdateCredentialsParams = {
            data: bearerCredentials,
            encrypted: false,
        }
        const auth = new Auth(serverConnection, lspRouter)
        const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

        assert(!credentialsProvider.hasCredentials('bearer'))

        // @ts-ignore
        await clientConnection.sendRequest(
            credentialsProtocolMethodNames.bearerCredentialsUpdate,
            ParameterStructures.byPosition,
            updateRequest
        )

        assert(credentialsProvider.hasCredentials('bearer'))
        assert.deepEqual(credentialsProvider.getCredentials('bearer'), bearerCredentials)
    })

    it('Handles Set Bearer credentials request', async () => {
        const updateRequest: UpdateCredentialsParams = {
            data: bearerCredentials,
            encrypted: false,
        }
        const auth = new Auth(serverConnection, lspRouter)
        const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

        assert(!credentialsProvider.hasCredentials('bearer'))

        await clientConnection.sendRequest(credentialsProtocolMethodNames.bearerCredentialsUpdate, updateRequest)

        assert(credentialsProvider.hasCredentials('bearer'))
        assert.deepEqual(credentialsProvider.getCredentials('bearer'), bearerCredentials)
    })

    it('Updates connection metadata on receiving Set Bearer credentials request with metadata', async () => {
        const CONNECTION_METADATA = {
            sso: {
                startUrl: 'testStartUrl',
            },
        }

        const updateRequest: UpdateCredentialsParams = {
            data: bearerCredentials,
            metadata: CONNECTION_METADATA,
            encrypted: false,
        }
        const auth = new Auth(serverConnection, lspRouter)
        const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

        assert(!credentialsProvider.getConnectionMetadata())

        await clientConnection.sendRequest(credentialsProtocolMethodNames.bearerCredentialsUpdate, updateRequest)

        assert.deepEqual(credentialsProvider.getConnectionMetadata(), CONNECTION_METADATA)
    })

    it('Requests connection metadata on receiving Set Bearer credentials request without metadata', async () => {
        const CONNECTION_METADATA = {
            sso: {
                startUrl: 'testStartUrl',
            },
        }
        clientConnection.onRequest(credentialsProtocolMethodNames.getConnectionMetadata, () => {
            return CONNECTION_METADATA
        })

        const updateRequest: UpdateCredentialsParams = {
            data: bearerCredentials,
            encrypted: false,
        }
        const auth = new Auth(serverConnection, lspRouter)
        const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

        assert(!credentialsProvider.getConnectionMetadata())

        await clientConnection.sendRequest(credentialsProtocolMethodNames.bearerCredentialsUpdate, updateRequest)

        assert.deepEqual(credentialsProvider.getConnectionMetadata(), CONNECTION_METADATA)
    })

    it('Updates Bearer credentials on failed get connection metadata request', async () => {
        clientConnection.onRequest(credentialsProtocolMethodNames.getConnectionMetadata, () => {
            console.log('FAILING GET METADATA REQUEST')
            throw new Error('TEST ERROR')
        })

        const updateRequest: UpdateCredentialsParams = {
            data: bearerCredentials,
            encrypted: false,
        }
        const auth = new Auth(serverConnection, lspRouter)
        const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

        await clientConnection.sendRequest(credentialsProtocolMethodNames.bearerCredentialsUpdate, updateRequest)

        assert.deepEqual(credentialsProvider.getConnectionMetadata(), undefined)
        assert.deepEqual(credentialsProvider.getCredentials('bearer'), bearerCredentials)
    })

    it('Handles Bearer credentials delete request', done => {
        const updateRequest: UpdateCredentialsParams = {
            data: bearerCredentials,
            encrypted: false,
        }
        const auth = new Auth(serverConnection, lspRouter)
        const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

        assert(!credentialsProvider.hasCredentials('bearer'))

        serverConnection.onNotification(credentialsProtocolMethodNames.bearerCredentialsDelete, () => {
            assert(!credentialsProvider.hasCredentials('bearer'))
            assert(credentialsProvider.getCredentials('bearer') === undefined)
            done()
        })
        clientConnection.sendNotification(credentialsProtocolMethodNames.bearerCredentialsDelete, updateRequest)
    })

    it('Handles bearer-alternate credentials routing', async () => {
        const alternateCredentials: BearerCredentials = {
            token: 'alternateToken',
        }
        const updateRequest: UpdateCredentialsParams = {
            data: alternateCredentials,
            encrypted: false,
        }
        // Add credentialkey to route to alternate storage
        ;(updateRequest as any).credentialkey = 'atx-bearer'

        const auth = new Auth(serverConnection, lspRouter)
        const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()
        const atxCredentialsProvider: CredentialsProvider = auth.getAtxCredentialsProvider()

        assert(!atxCredentialsProvider.hasCredentials('bearer'))
        assert(!credentialsProvider.hasCredentials('bearer'))

        await clientConnection.sendRequest(credentialsProtocolMethodNames.bearerCredentialsUpdate, updateRequest)

        assert(atxCredentialsProvider.hasCredentials('bearer'))
        assert(!credentialsProvider.hasCredentials('bearer'))
        assert.deepEqual(atxCredentialsProvider.getCredentials('bearer'), alternateCredentials)
        assert(credentialsProvider.getCredentials('bearer') === undefined)
    })

    it('Rejects when IAM credentials are invalid', async () => {
        const malformedIamCredentials = {
            accessKeyId: 'testKey',
            sessionToken: 'testSession',
        }
        const updateIamRequest: UpdateCredentialsParams = {
            data: malformedIamCredentials as IamCredentials,
            encrypted: false,
        }
        const auth = new Auth(serverLspConnectionMock, lspRouter)
        const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

        await assert.rejects(authHandlers.iamUpdateHandler(updateIamRequest), /Invalid IAM credentials/)
        assert(!credentialsProvider.getCredentials('iam'))
    })

    it('Rejects when bearer credentials are invalid', async () => {
        const malformedBearerCredentials = {
            token: undefined as unknown,
        }
        const updateBearerRequest: UpdateCredentialsParams = {
            data: malformedBearerCredentials as BearerCredentials,
            encrypted: false,
        }
        const auth = new Auth(serverLspConnectionMock, lspRouter)
        const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

        await assert.rejects(authHandlers.bearerUpdateHandler(updateBearerRequest), /Invalid bearer credentials/)
        assert(!credentialsProvider.getCredentials('bearer'))
    })

    describe('Credentials provider', () => {
        it('Prevents modifying IAM credentials object', async () => {
            const updateIamRequest: UpdateCredentialsParams = {
                data: iamCredentials,
                encrypted: false,
            }
            const auth = new Auth(serverLspConnectionMock, lspRouter)
            const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

            await authHandlers.iamUpdateHandler(updateIamRequest)

            let creds: any = credentialsProvider.getCredentials('iam')
            const initialAccessKey = creds.accessKeyId

            assert.throws(() => (creds.accessKeyId = 'anotherKey'), /Cannot assign to read only property/)
            creds = {}
            assert((credentialsProvider.getCredentials('iam') as IamCredentials).accessKeyId === initialAccessKey)
        })

        it('Prevents modifying Bearer credentials object', async () => {
            const updateBearerRequest: UpdateCredentialsParams = {
                data: bearerCredentials,
                encrypted: false,
            }

            const auth = new Auth(serverLspConnectionMock, lspRouter)
            const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

            await authHandlers.bearerUpdateHandler(updateBearerRequest)

            let creds: any = credentialsProvider.getCredentials('bearer')
            const initialToken = creds.token
            assert.throws(() => (creds.token = 'anotherToken'), /Cannot assign to read only property/)
            creds = {}
            assert((credentialsProvider.getCredentials('bearer') as BearerCredentials).token === initialToken)
        })

        it('Throws on unsupported type', async () => {
            const auth = new Auth(serverLspConnectionMock, lspRouter)
            const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

            assert.throws(
                () => credentialsProvider.hasCredentials('unsupported_type' as CredentialsType),
                /Unsupported credentials type/
            )
            assert.throws(
                () => credentialsProvider.getCredentials('unsupported_type' as CredentialsType),
                /Unsupported credentials type/
            )
        })

        it('getConnectionType return builderId', async () => {
            const CONNECTION_METADATA = {
                sso: {
                    startUrl: BUILDER_ID_START_URL,
                },
            }

            const updateRequest: UpdateCredentialsParams = {
                data: bearerCredentials,
                metadata: CONNECTION_METADATA,
                encrypted: false,
            }
            const auth = new Auth(serverConnection, lspRouter)
            const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

            await clientConnection.sendRequest(credentialsProtocolMethodNames.bearerCredentialsUpdate, updateRequest)

            assert.deepEqual(credentialsProvider.getConnectionType(), 'builderId')
        })

        it('getConnectionType return identityCenter for start url', async () => {
            const CONNECTION_METADATA = {
                sso: {
                    startUrl: 'https://idc.awsapps.com/start',
                },
            }

            const updateRequest: UpdateCredentialsParams = {
                data: bearerCredentials,
                metadata: CONNECTION_METADATA,
                encrypted: false,
            }
            const auth = new Auth(serverConnection, lspRouter)
            const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

            await clientConnection.sendRequest(credentialsProtocolMethodNames.bearerCredentialsUpdate, updateRequest)

            assert.deepEqual(credentialsProvider.getConnectionType(), 'identityCenter')
        })

        it('getConnectionType return identityCenter for issuer url', async () => {
            const CONNECTION_METADATA = {
                sso: {
                    startUrl: 'https://idc.awsapps.com/start',
                },
            }

            const updateRequest: UpdateCredentialsParams = {
                data: bearerCredentials,
                metadata: CONNECTION_METADATA,
                encrypted: false,
            }
            const auth = new Auth(serverConnection, lspRouter)
            const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

            await clientConnection.sendRequest(credentialsProtocolMethodNames.bearerCredentialsUpdate, updateRequest)

            assert.deepEqual(credentialsProvider.getConnectionType(), 'identityCenter')
        })

        it('getConnectionType return external_idp for non-IdC bearer', async () => {
            const CONNECTION_METADATA = {
                sso: {
                    startUrl: 'https://some.nice.example.com',
                },
            }

            const updateRequest: UpdateCredentialsParams = {
                data: bearerCredentials,
                metadata: CONNECTION_METADATA,
                encrypted: false,
            }
            const auth = new Auth(serverConnection, lspRouter)
            const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

            await clientConnection.sendRequest(credentialsProtocolMethodNames.bearerCredentialsUpdate, updateRequest)

            assert.deepEqual(credentialsProvider.getConnectionType(), 'external_idp')
        })

        it('getConnectionType return none', async () => {
            const CONNECTION_METADATA = {
                sso: {},
            }

            const updateRequest: UpdateCredentialsParams = {
                data: bearerCredentials,
                metadata: CONNECTION_METADATA,
                encrypted: false,
            }
            const auth = new Auth(serverConnection, lspRouter)
            const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

            await clientConnection.sendRequest(credentialsProtocolMethodNames.bearerCredentialsUpdate, updateRequest)

            assert.deepEqual(credentialsProvider.getConnectionType(), 'none')
        })
    })

    describe('Encrypted credentials', () => {
        it('Rejects when encrypted flag is set wrong', async () => {
            const updateIamRequest: UpdateCredentialsParams = {
                data: iamCredentials as IamCredentials,
                encrypted: true,
            }
            const auth = new Auth(serverLspConnectionMock, lspRouter)
            const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

            await assert.rejects(authHandlers.iamUpdateHandler(updateIamRequest), /No encryption key/)

            assert(!credentialsProvider.getCredentials('iam'))
        })

        it('Handles encrypted IAM credentials', async () => {
            const auth = new Auth(serverLspConnectionMock, lspRouter, encryptionKey.toString('base64'), 'JWT')
            const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

            const payload = { data: iamCredentials }

            const jwt = await new jose.EncryptJWT(payload)
                .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
                .encrypt(encryptionKey)

            const updateIamRequest: UpdateCredentialsParams = {
                data: jwt,
                encrypted: true,
            }
            await authHandlers.iamUpdateHandler(updateIamRequest)
            assert.deepEqual(credentialsProvider.getCredentials('iam'), iamCredentials)
        })

        it('Handles encrypted bearer credentials', async () => {
            const auth = new Auth(serverLspConnectionMock, lspRouter, encryptionKey.toString('base64'), 'JWT')
            const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

            const payload = { data: bearerCredentials }

            const jwt = await new jose.EncryptJWT(payload)
                .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
                .encrypt(encryptionKey)

            const updateBearerRequest: UpdateCredentialsParams = {
                data: jwt,
                encrypted: true,
            }
            await authHandlers.bearerUpdateHandler(updateBearerRequest)
            assert.deepEqual(credentialsProvider.getCredentials('bearer'), bearerCredentials)
        })

        it('Rejects if encryption algorithm is not direct A256GCM', async () => {
            const auth = new Auth(serverLspConnectionMock, lspRouter, encryptionKey.toString('base64'), 'JWT')
            const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

            const payload = { data: bearerCredentials }

            const jwt = await new jose.EncryptJWT(payload)
                .setProtectedHeader({ alg: 'dir', enc: 'A128CBC-HS256' })
                .encrypt(encryptionKey)

            const updateBearerRequest: UpdateCredentialsParams = {
                data: jwt,
                encrypted: true,
            }
            await assert.rejects(
                authHandlers.bearerUpdateHandler(updateBearerRequest),
                isEncryptionRequiredError(/^Credentials must be encrypted$/)
            )
            assert(!credentialsProvider.getCredentials('bearer'))
        })

        it('Verifies JWT claims', async () => {
            const auth = new Auth(serverLspConnectionMock, lspRouter, encryptionKey.toString('base64'), 'JWT')
            const credentialsProvider: CredentialsProvider = auth.getCredentialsProvider()

            const payload = { data: bearerCredentials }

            const jwt = await new jose.EncryptJWT(payload)
                .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
                .setNotBefore(new Date().getTime() / 1000 + 50) //allows up to 60s clockTolerance
                .setExpirationTime(new Date().getTime() / 1000 - 70) //not allowed
                .encrypt(encryptionKey)

            const updateBearerRequest: UpdateCredentialsParams = {
                data: jwt,
                encrypted: true,
            }
            await assert.rejects(
                authHandlers.bearerUpdateHandler(updateBearerRequest),
                /"exp" claim timestamp check failed/
            )
            assert(!credentialsProvider.getCredentials('bearer'))
        })
    })

    describe('Credentials updates in a session with an encryption key', () => {
        const storedIam: IamCredentials = { accessKeyId: 'storedKey', secretAccessKey: 'storedSecret' }
        const storedBearer: BearerCredentials = { token: 'storedToken' }
        const storedAtx: BearerCredentials = { token: 'storedAtxToken' }
        const storedMetadata = { sso: { startUrl: 'https://stored.awsapps.com/start' } }
        const plainIam: IamCredentials = { accessKeyId: 'plainKey', secretAccessKey: 'plainSecret' }
        const plainBearer: BearerCredentials = { token: 'plainToken' }
        const plainMetadata = { sso: { startUrl: BUILDER_ID_START_URL } }

        let credentialsProvider: CredentialsProvider
        let atxCredentialsProvider: CredentialsProvider

        // The three update paths, each called with the same request
        const updatePaths = [
            { name: 'IAM', send: (request: any) => authHandlers.iamUpdateHandler(request) },
            { name: 'bearer', send: (request: any) => authHandlers.bearerUpdateHandler(request) },
            {
                name: 'atx-bearer',
                send: (request: any) =>
                    authHandlers.bearerUpdateHandler(
                        request !== null && typeof request === 'object' && !Array.isArray(request)
                            ? { ...request, credentialkey: 'atx-bearer' }
                            : request
                    ),
            },
        ]

        function assertStoredCredentialsKept() {
            assert.deepStrictEqual(credentialsProvider.getCredentials('iam'), storedIam)
            assert.deepStrictEqual(credentialsProvider.getCredentials('bearer'), storedBearer)
            assert.deepStrictEqual(atxCredentialsProvider.getCredentials('bearer'), storedAtx)
            assert.deepStrictEqual(credentialsProvider.getConnectionMetadata(), storedMetadata)
        }

        // What the runtime logged and which deletions it announced since the stored credentials were set up
        const consoleMock = serverLspConnectionMock.console as unknown as Record<string, (line: string) => void>
        const originalConsole = { ...consoleMock }
        const originalOnCredentialsDeletion = lspRouter.onCredentialsDeletion
        // Every line logged at any level, and the warnings among them
        let logged: string[]
        let warnings: string[]
        let announcedDeletions: CredentialsType[]
        const notEncryptedLog = 'Runtime: Rejected a credentials update without encrypted: true and a JWE'
        const notObjectLog = 'Runtime: Rejected a credentials update request that is not an object'
        const notDecryptedLog = /^Runtime: Credentials could not be decrypted \(ERR_[A-Z_]+\)$/

        // Checked after every test in this block
        function assertNoSecretsLogged() {
            const secrets = [
                ...['plainToken', 'plainKey', 'plainSecret', 'storedToken', 'storedKey', 'storedSecret'],
                ...['storedAtxToken', 'newToken', 'newKey', 'newSecret', 'newAtxToken', 'clientToken'],
                ...['stored.awsapps.com', 'new.awsapps.com', BUILDER_ID_START_URL, 'sender-chosen-text', 'SENDER'],
            ]
            for (const line of logged) {
                assert(!secrets.some(secret => line.includes(secret)), `Logged: ${line}`)
                assert(!line.includes('eyJ'), `Logged a JWE: ${line}`)
            }
        }

        async function storeBearerAndAtxCredentials() {
            await authHandlers.bearerUpdateHandler({
                data: await encryptCredentials(storedBearer),
                metadata: storedMetadata,
                encrypted: true,
            })
            await authHandlers.bearerUpdateHandler({
                data: await encryptCredentials(storedAtx),
                encrypted: true,
                credentialkey: 'atx-bearer',
            } as UpdateCredentialsParams)
        }

        beforeEach(async () => {
            const auth = new Auth(serverLspConnectionMock, lspRouter, encryptionKey.toString('base64'), 'JWT')
            credentialsProvider = auth.getCredentialsProvider()
            atxCredentialsProvider = auth.getAtxCredentialsProvider()

            await authHandlers.iamUpdateHandler({ data: await encryptCredentials(storedIam), encrypted: true })
            await storeBearerAndAtxCredentials()
            assertStoredCredentialsKept()

            logged = []
            warnings = []
            announcedDeletions = []
            for (const level of ['info', 'log', 'error', 'warn']) {
                consoleMock[level] = (line: string) => {
                    logged.push(String(line))
                    if (level === 'warn') {
                        warnings.push(String(line))
                    }
                }
            }
            lspRouter.onCredentialsDeletion = (type: CredentialsType) => announcedDeletions.push(type)
        })

        afterEach(() => {
            try {
                assertNoSecretsLogged()
            } finally {
                sinon.restore()
                Object.assign(consoleMock, originalConsole)
                lspRouter.onCredentialsDeletion = originalOnCredentialsDeletion
            }
        })

        it('Warns when the session key is not 256 bits', () => {
            for (const key of [randomBytes(16).toString('base64'), randomBytes(32).toString('hex')]) {
                warnings = []
                new Auth(serverLspConnectionMock, lspRouter, key, 'JWT')
                assert.deepStrictEqual(warnings, [
                    `Runtime: The credentials encryption key is ${Buffer.from(key, 'base64').length * 8} bits, not 256 bits`,
                ])
            }
            warnings = []
            new Auth(serverLspConnectionMock, lspRouter, encryptionKey.toString('base64'), 'JWT')
            assert.deepStrictEqual(warnings, [])
        })

        it('Rejects plaintext credentials whatever the encrypted flag is', async () => {
            const requests = [
                { name: 'IAM', send: authHandlers.iamUpdateHandler, data: plainIam },
                { name: 'bearer', send: authHandlers.bearerUpdateHandler, data: plainBearer },
            ]
            let sent = 0
            for (const { name, send, data } of requests) {
                for (const request of [
                    { data, metadata: plainMetadata, encrypted: false },
                    { data, metadata: plainMetadata },
                    { data, metadata: plainMetadata, encrypted: null },
                    { data, metadata: plainMetadata, encrypted: 0 },
                    { data, metadata: plainMetadata, encrypted: '' },
                    { data, metadata: plainMetadata, encrypted: false, credentialkey: 'atx-bearer' },
                    { data, credentialkey: 'atx-bearer' },
                ]) {
                    await assert.rejects(
                        send(request as unknown as UpdateCredentialsParams),
                        isEncryptionRequiredError(/^Credentials must be encrypted$/),
                        `${name}: ${JSON.stringify(request)}`
                    )
                    sent++
                }
            }
            assertStoredCredentialsKept()
            assert.deepStrictEqual(warnings, Array(sent).fill(notEncryptedLog))
        })

        it('Rejects data without encrypted: true, or that is not a dir/A256GCM JWE of claims made with the session key', async () => {
            const jwe = await encryptCredentials(plainBearer)
            const notEncrypted = /^Credentials must be encrypted$/
            const notDecrypted = /^Credentials could not be decrypted$/
            const cases: { request: any; message: RegExp }[] = [
                { request: { data: plainBearer, encrypted: true }, message: notEncrypted },
                { request: { data: 42, encrypted: true }, message: notEncrypted },
                { request: { data: true, encrypted: true }, message: notEncrypted },
                { request: { data: [jwe], encrypted: true }, message: notEncrypted },
                { request: { data: '', encrypted: true }, message: notEncrypted },
                { request: { data: 'not a jwe', encrypted: true }, message: notEncrypted },
                { request: { data: 'a.b.c', encrypted: true }, message: notEncrypted },
                { request: { data: 'a.b.c.d.e', encrypted: true }, message: notEncrypted },
                { request: { data: jwe, encrypted: false }, message: notEncrypted },
                { request: { data: jwe }, message: notEncrypted },
                { request: { data: jwe, encrypted: 'true' }, message: notEncrypted },
                { request: { data: jwe, encrypted: 1 }, message: notEncrypted },
                {
                    request: {
                        data: await encryptCredentials(plainBearer, encryptionKey, 'A128CBC-HS256'),
                        encrypted: true,
                    },
                    message: notEncrypted,
                },
                {
                    request: {
                        data: await new jose.EncryptJWT({ data: plainBearer })
                            .setProtectedHeader({ alg: 'A256KW', enc: 'A256GCM' })
                            .encrypt(encryptionKey),
                        encrypted: true,
                    },
                    message: notEncrypted,
                },
                {
                    request: { data: await encryptCredentials(plainBearer, randomBytes(32)), encrypted: true },
                    message: notDecrypted,
                },
                // the authentication tag with its first character changed
                {
                    request: { data: withJwePart(jwe, 4, tag => flipFirstCharacter(tag)), encrypted: true },
                    message: notDecrypted,
                },
                // an initialization vector of the wrong length
                { request: { data: withJwePart(jwe, 2, () => 'AAAA'), encrypted: true }, message: notDecrypted },
                // a payload that is not a JSON object
                {
                    request: {
                        data: await new jose.CompactEncrypt(new TextEncoder().encode(JSON.stringify('plainToken')))
                            .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
                            .encrypt(encryptionKey),
                        encrypted: true,
                    },
                    message: notDecrypted,
                },
            ]
            for (const { name, send } of updatePaths) {
                for (const { request, message } of cases) {
                    logged = []
                    warnings = []
                    await assert.rejects(
                        send(request),
                        isEncryptionRequiredError(message),
                        `${name}: ${JSON.stringify(request)}`
                    )
                    if (message === notEncrypted) {
                        assert.deepStrictEqual(warnings, [notEncryptedLog])
                    } else {
                        assert.strictEqual(warnings.length, 1)
                        assert.match(warnings[0], notDecryptedLog)
                    }
                    assertNoSecretsLogged()
                }
            }
            assertStoredCredentialsKept()
        })

        it('Rejects a JWE made with the session key whose data member is missing or falsy', async () => {
            const payloads = [
                ...[{}, { ...plainBearer }, { ...plainIam }, { Data: plainBearer }],
                ...[{ data: null }, { data: 0 }, { data: false }, { data: '' }],
            ]
            for (const payload of payloads) {
                for (const { name, send } of updatePaths) {
                    await assert.rejects(
                        send({ data: await encryptPayload(payload), encrypted: true }),
                        isPlainError('JWT payload not found'),
                        `${name}: ${JSON.stringify(payload)}`
                    )
                }
            }
            assertStoredCredentialsKept()
            assert.deepStrictEqual(warnings, [])
        })

        it('Does not put JWE header text in the error', async () => {
            const jwe = await new jose.EncryptJWT({ data: plainBearer })
                .setProtectedHeader({
                    alg: 'dir',
                    enc: 'A256GCM',
                    crit: ['sender-chosen-text'],
                    'sender-chosen-text': 1,
                })
                .encrypt(encryptionKey, { crit: { 'sender-chosen-text': true } })

            for (const { send } of updatePaths) {
                await assert.rejects(send({ data: jwe, encrypted: true }), (error: Error) => {
                    isEncryptionRequiredError(/^Credentials could not be decrypted$/)(error)
                    assert(!error.message.includes('sender-chosen-text'))
                    return true
                })
            }
            assertStoredCredentialsKept()
            assert.deepStrictEqual(
                warnings,
                Array(updatePaths.length).fill('Runtime: Credentials could not be decrypted (ERR_JOSE_NOT_SUPPORTED)')
            )
        })

        it('Rejects requests that are not objects', async () => {
            const jwe = await encryptCredentials(plainBearer)
            const requests = [null, undefined, jwe, 42, [{ data: jwe, encrypted: true }]]
            for (const { name, send } of updatePaths) {
                for (const request of requests) {
                    await assert.rejects(
                        send(request),
                        isEncryptionRequiredError(/^Credentials update request must be an object$/),
                        `${name}: ${JSON.stringify(request)}`
                    )
                }
            }
            assertStoredCredentialsKept()
            assert.deepStrictEqual(warnings, Array(updatePaths.length * requests.length).fill(notObjectLog))
        })

        it('Keeps the claim errors of a JWE made with the session key', async () => {
            const now = Math.floor(Date.now() / 1000)
            const expired = await new jose.EncryptJWT({ data: plainBearer })
                .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
                .setExpirationTime(now - 120)
                .encrypt(encryptionKey)
            const notYetValid = await new jose.EncryptJWT({ data: plainBearer })
                .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
                .setNotBefore(now + 120)
                .encrypt(encryptionKey)

            // A plain Error with jose's message, without the decrypted claims that the jose error holds
            for (const { send } of updatePaths) {
                await assert.rejects(
                    send({ data: expired, encrypted: true }),
                    isPlainError('"exp" claim timestamp check failed')
                )
                await assert.rejects(
                    send({ data: notYetValid, encrypted: true }),
                    isPlainError('"nbf" claim timestamp check failed')
                )
            }
            assertStoredCredentialsKept()
            assert.deepStrictEqual(warnings, [])
        })

        it('Accepts JWEs made with the session key for IAM, bearer and atx-bearer credentials', async () => {
            const newIam: IamCredentials = { accessKeyId: 'newKey', secretAccessKey: 'newSecret', sessionToken: 'new' }
            const newBearer: BearerCredentials = { token: 'newToken' }
            const newAtx: BearerCredentials = { token: 'newAtxToken' }
            const newMetadata = { sso: { startUrl: 'https://new.awsapps.com/start' } }

            await authHandlers.iamUpdateHandler({ data: await encryptCredentials(newIam), encrypted: true })
            await authHandlers.bearerUpdateHandler({
                data: await encryptCredentials(newBearer),
                metadata: newMetadata,
                encrypted: true,
            })
            await authHandlers.bearerUpdateHandler({
                data: await encryptCredentials(newAtx),
                encrypted: true,
                credentialkey: 'atx-bearer',
            } as UpdateCredentialsParams)

            assert.deepStrictEqual(credentialsProvider.getCredentials('iam'), newIam)
            assert.deepStrictEqual(credentialsProvider.getCredentials('bearer'), newBearer)
            assert.deepStrictEqual(atxCredentialsProvider.getCredentials('bearer'), newAtx)
            assert.deepStrictEqual(credentialsProvider.getConnectionMetadata(), newMetadata)
            assert.deepStrictEqual(warnings, [])
        })

        it('Accepts the JWE forms that the Amazon Q clients send', async () => {
            const key = encryptionKey.toString('base64')
            const now = Math.floor(Date.now() / 1000)
            const payload = new TextEncoder().encode(JSON.stringify({ data: { token: 'clientToken' } }))
            const forms = [
                // made by the runtime in getSsoToken results, then sent back
                await encryptObjectWithKey({ data: { token: 'clientToken' } }, key),
                // header members in another order
                await new jose.CompactEncrypt(payload)
                    .setProtectedHeader({ enc: 'A256GCM', alg: 'dir' })
                    .encrypt(encryptionKey),
                // nbf and exp as header parameters
                await new jose.CompactEncrypt(payload)
                    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM', nbf: now - 60, exp: now + 60 })
                    .encrypt(encryptionKey),
            ]
            for (const data of forms) {
                authHandlers.bearerDeleteHandler()
                await authHandlers.bearerUpdateHandler({
                    data,
                    metadata: storedMetadata,
                    encrypted: true,
                    credentialkey: null,
                } as unknown as UpdateCredentialsParams)
                assert.deepStrictEqual(credentialsProvider.getCredentials('bearer'), { token: 'clientToken' })
            }
            assert.deepStrictEqual(warnings, [])
        })

        it('Clears the credentials for a payload without data, as Amazon Q for Eclipse sends when its token expires', async () => {
            const requests: object[] = [
                { encrypted: false },
                { data: null, metadata: null, encrypted: false },
                {},
                { encrypted: true },
                { data: undefined, metadata: plainMetadata, encrypted: true },
            ]
            for (const request of requests) {
                await storeBearerAndAtxCredentials()

                await assert.rejects(
                    authHandlers.bearerUpdateHandler(request as UpdateCredentialsParams),
                    isPlainError('Invalid bearer credentials')
                )
                assert(!credentialsProvider.hasCredentials('bearer'))
                assert(!atxCredentialsProvider.hasCredentials('bearer'))
                assert.deepStrictEqual(credentialsProvider.getCredentials('iam'), storedIam)
                assert.deepStrictEqual(credentialsProvider.getConnectionMetadata(), storedMetadata)
            }

            await storeBearerAndAtxCredentials()
            for (const request of requests) {
                await authHandlers.iamUpdateHandler({ data: await encryptCredentials(storedIam), encrypted: true })

                await assert.rejects(
                    authHandlers.iamUpdateHandler(request as UpdateCredentialsParams),
                    isPlainError('Invalid IAM credentials')
                )
                assert(!credentialsProvider.hasCredentials('iam'))
                assert.deepStrictEqual(credentialsProvider.getCredentials('bearer'), storedBearer)
                assert.deepStrictEqual(atxCredentialsProvider.getCredentials('bearer'), storedAtx)
                assert.deepStrictEqual(credentialsProvider.getConnectionMetadata(), storedMetadata)
            }
            assert.deepStrictEqual(announcedDeletions, [])
            assert.deepStrictEqual(warnings, [])
        })

        it('Logs only that decryption failed for an error that is not a jose error', async () => {
            const jwe = await encryptCredentials(plainBearer)
            sinon.stub(jose, 'jwtDecrypt').get(() => async () => {
                throw Object.assign(new TypeError('SENDER text in an error that is not a jose error'), {
                    code: 'SENDER-CODE',
                })
            })

            for (const { send } of updatePaths) {
                await assert.rejects(
                    send({ data: jwe, encrypted: true }),
                    isEncryptionRequiredError(/^Credentials could not be decrypted$/)
                )
            }
            assertStoredCredentialsKept()
            assert.deepStrictEqual(
                warnings,
                Array(updatePaths.length).fill('Runtime: Credentials could not be decrypted (unknown error)')
            )
        })

        it('Reads the data and the encrypted flag of a request once', async () => {
            const newBearer: BearerCredentials = { token: 'newToken' }
            // A getter that returns the first value on the first read and the other value after that
            const changing = (first: unknown, later: unknown) => {
                let reads = 0
                return () => (reads++ === 0 ? first : later)
            }

            const encrypted = Object.defineProperties(
                { metadata: storedMetadata },
                {
                    data: { get: changing(await encryptCredentials(newBearer), plainBearer), enumerable: true },
                    encrypted: { get: changing(true, false), enumerable: true },
                }
            )
            await authHandlers.bearerUpdateHandler(encrypted as unknown as UpdateCredentialsParams)
            assert.deepStrictEqual(credentialsProvider.getCredentials('bearer'), newBearer)

            const dataless = Object.defineProperties(
                { metadata: storedMetadata, encrypted: false },
                { data: { get: changing(undefined, plainBearer), enumerable: true } }
            )
            await assert.rejects(
                authHandlers.bearerUpdateHandler(dataless as unknown as UpdateCredentialsParams),
                isPlainError('Invalid bearer credentials')
            )
            assert(!credentialsProvider.hasCredentials('bearer'))
            assert.deepStrictEqual(warnings, [])
        })

        it('Sends E_ENCRYPTION_REQUIRED to the client without the request data', async () => {
            const auth = new Auth(serverConnection, lspRouter, encryptionKey.toString('base64'), 'JWT')

            await assert.rejects(
                clientConnection.sendRequest(credentialsProtocolMethodNames.bearerCredentialsUpdate, {
                    data: plainBearer,
                    metadata: plainMetadata,
                    encrypted: false,
                }),
                (error: unknown) => {
                    assert(error instanceof ResponseError)
                    assert.strictEqual(error.code, LSPErrorCodes.RequestFailed)
                    assert.deepStrictEqual(error.data, { awsErrorCode: AwsErrorCodes.E_ENCRYPTION_REQUIRED })
                    assert.strictEqual(error.message, 'Credentials must be encrypted')
                    return true
                }
            )
            assert(!auth.getCredentialsProvider().hasCredentials('bearer'))
            assert.strictEqual(auth.getCredentialsProvider().getConnectionMetadata(), undefined)
        })
    })

    describe('Credentials updates in a session without an encryption key', () => {
        it('Accepts plaintext credentials with the encrypted flag left out', async () => {
            const auth = new Auth(serverLspConnectionMock, lspRouter)
            const credentialsProvider = auth.getCredentialsProvider()
            const atxCredentialsProvider = auth.getAtxCredentialsProvider()
            const metadata = { sso: { startUrl: BUILDER_ID_START_URL } }

            await authHandlers.iamUpdateHandler({ data: iamCredentials })
            await authHandlers.bearerUpdateHandler({ data: bearerCredentials, metadata })
            await authHandlers.bearerUpdateHandler({
                data: { token: 'atxToken' },
                credentialkey: 'atx-bearer',
            } as UpdateCredentialsParams)

            assert.deepStrictEqual(credentialsProvider.getCredentials('iam'), iamCredentials)
            assert.deepStrictEqual(credentialsProvider.getCredentials('bearer'), bearerCredentials)
            assert.deepStrictEqual(atxCredentialsProvider.getCredentials('bearer'), { token: 'atxToken' })
            assert.deepStrictEqual(credentialsProvider.getConnectionMetadata(), metadata)
        })

        it('Treats a JWE without the encrypted flag as plaintext, which is not valid credentials', async () => {
            const auth = new Auth(serverLspConnectionMock, lspRouter)
            const credentialsProvider = auth.getCredentialsProvider()
            await authHandlers.bearerUpdateHandler({ data: bearerCredentials, metadata: {} })

            await assert.rejects(
                authHandlers.bearerUpdateHandler({ data: await encryptCredentials(bearerCredentials) }),
                isPlainError('Invalid bearer credentials')
            )
            assert(!credentialsProvider.hasCredentials('bearer'))
        })

        it('Rejects encrypted bearer credentials with No encryption key', async () => {
            const auth = new Auth(serverLspConnectionMock, lspRouter)
            const credentialsProvider = auth.getCredentialsProvider()
            await authHandlers.bearerUpdateHandler({ data: bearerCredentials, metadata: {} })

            await assert.rejects(
                authHandlers.bearerUpdateHandler({
                    data: await encryptCredentials(bearerCredentials),
                    encrypted: true,
                }),
                isPlainError('No encryption key')
            )
            assert.deepStrictEqual(credentialsProvider.getCredentials('bearer'), bearerCredentials)
        })

        it('Keeps the handling of other encrypted flag values and of a request that is not an object', async () => {
            const auth = new Auth(serverLspConnectionMock, lspRouter)
            const credentialsProvider = auth.getCredentialsProvider()
            const otherCredentials: BearerCredentials = { token: 'otherToken' }
            await authHandlers.bearerUpdateHandler({ data: bearerCredentials, metadata: {} })

            // a truthy flag takes the encrypted path
            await assert.rejects(
                authHandlers.bearerUpdateHandler({ data: otherCredentials, encrypted: 1 } as any),
                isPlainError('No encryption key')
            )
            assert.deepStrictEqual(credentialsProvider.getCredentials('bearer'), bearerCredentials)

            // a falsy flag takes the plaintext path
            await authHandlers.bearerUpdateHandler({ data: otherCredentials, metadata: {}, encrypted: null } as any)
            assert.deepStrictEqual(credentialsProvider.getCredentials('bearer'), otherCredentials)

            await assert.rejects(authHandlers.bearerUpdateHandler(null as any), TypeError)
            assert.deepStrictEqual(credentialsProvider.getCredentials('bearer'), otherCredentials)
        })
    })
})
