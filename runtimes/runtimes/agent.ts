import Ajv, { ErrorObject, ValidateFunction } from 'ajv'
import {
    Agent,
    BedrockTools,
    CancellationToken,
    GetToolsOptions,
    InferSchema,
    ObjectSchema,
    ToolClassification,
    Tools,
    ToolSpec,
} from '../server-interface'

type Tool<T, R> = {
    name: string
    description: string
    inputSchema: ObjectSchema
    validate: (input: T, token?: CancellationToken) => boolean | ValidateFunction<unknown>['errors']
    invoke: (input: T, token?: CancellationToken, updates?: WritableStream) => Promise<R>
}

export const newAgent = (): Agent => {
    // No prototype, so every tool name, including `__proto__` and `constructor`, is an own key
    // and a lookup only finds tools that were added
    const tools: Record<string, Tool<any, any>> = Object.create(null)
    const ajv = new Ajv({ strictSchema: false })
    const builtInToolNames: string[] = []
    const builtInWriteToolNames: string[] = []

    return {
        addTool: <T extends InferSchema<S['inputSchema']>, S extends ToolSpec>(
            spec: S,
            handler: (input: T, token?: CancellationToken) => Promise<any>,
            toolClassification?: ToolClassification
        ) => {
            const validator = ajv.compile(spec.inputSchema)
            const tool = {
                validate: (input: InferSchema<S['inputSchema']>) => {
                    const isValid = validator(input)
                    return validator.errors ?? isValid
                },
                invoke: handler,
                name: spec.name,
                description: spec.description,
                inputSchema: spec.inputSchema,
            }

            tools[spec.name] = tool
            if (
                toolClassification === ToolClassification.BuiltIn ||
                toolClassification === ToolClassification.BuiltInCanWrite
            ) {
                builtInToolNames.push(spec.name)
                if (toolClassification === ToolClassification.BuiltInCanWrite) {
                    builtInWriteToolNames.push(spec.name)
                }
            }
        },

        runTool: async (toolName: string, input: any, token?: CancellationToken, updates?: WritableStream) => {
            const tool = tools[toolName]
            if (!tool) {
                throw new Error(`Tool ${toolName} not found`)
            }

            const validateResult = tool.validate(input, token)
            if (validateResult !== true) {
                const errors = (validateResult as ValidateFunction['errors']) || []
                const errorDetails =
                    errors.map((err: ErrorObject) => `${err.instancePath || 'root'}: ${err.message}`).join('\n') ||
                    `\nReceived: ${input}`
                if (
                    errors.length === 1 &&
                    errors.at(0)?.instancePath === '/diffs' &&
                    errors.at(0)?.message === 'must be array'
                ) {
                    throw new Error(
                        `${toolName} tool input validation failed: ${errorDetails} in JSON format without quotation marks`
                    )
                }
                throw new Error(`${toolName} tool input validation failed: ${errorDetails}`)
            }

            return tool.invoke(input, token, updates)
        },

        getTools: <T extends GetToolsOptions>(options?: T) => {
            // we have to manually assert the type since
            // Typescript won't be able to infer the return type
            // from the if statement.
            if (options?.format === 'bedrock') {
                return Object.values(tools).map((tool: Tool<any, any>) => {
                    return {
                        toolSpecification: {
                            name: tool.name,
                            description: tool.description,
                            inputSchema: {
                                json: tool.inputSchema,
                            },
                        },
                    }
                }) as T extends { format: 'bedrock' } ? BedrockTools : never
            }

            return Object.values(tools).map((tool: Tool<any, any>) => {
                return {
                    name: tool.name,
                    description: tool.description,
                    inputSchema: tool.inputSchema,
                }
            }) as T extends { format: 'bedrock' } ? never : Tools
        },

        removeTool: (name: string) => {
            delete tools[name]
        },

        getBuiltInToolNames: () => {
            return builtInToolNames
        },

        getBuiltInWriteToolNames: () => {
            return builtInWriteToolNames
        },
    }
}
