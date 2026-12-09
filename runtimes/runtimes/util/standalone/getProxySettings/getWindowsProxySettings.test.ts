/*
 * Based on windows-system-proxy 1.0.0 (Apache-2.0).
 * https://github.com/httptoolkit/windows-system-proxy/blob/main/test/index.spec.ts
 */
import * as assert from 'assert'
import sinon from 'sinon'
import childProcess from 'node:child_process'
import { getWindowsSystemProxy } from './getWindowsProxySettings'

describe('getWindowsSystemProxy', () => {
    describe('with stubbed registry values', () => {
        let debug: sinon.SinonStub

        function stubRegistry(values: Record<string, string>) {
            sinon.stub(process, 'platform').value('win32')
            sinon.stub(childProcess, 'spawnSync').callsFake(((_command: string, args: string[]) => {
                const name = args[3]
                const value = values[name]
                return value === undefined
                    ? { status: 1, stdout: '' }
                    : { status: 0, stdout: `\r\n    ${name}    REG_SZ    ${value}\r\n` }
            }) as any)
        }

        beforeEach(() => {
            debug = sinon.stub(console, 'debug')
        })

        afterEach(() => {
            sinon.restore()
        })

        it('uses proxy credentials but does not log them', () => {
            stubRegistry({ ProxyEnable: '0x1', ProxyServer: 'https=alice:s3cret@proxy.example.com:8443' })

            const result = getWindowsSystemProxy()

            assert.strictEqual(result?.proxyUrl, 'https://alice:s3cret@proxy.example.com:8443')
            sinon.assert.calledWith(debug, 'Selected proxy URL: https://proxy.example.com:8443')
            for (const call of debug.getCalls()) {
                assert.ok(!String(call.args[0]).includes('s3cret'), String(call.args[0]))
            }
        })

        it('does not log part of a password as the proxy host', () => {
            stubRegistry({ ProxyEnable: '0x1', ProxyServer: 'https=alice:P@ssw0rd#1@proxy.example.com:8443' })

            getWindowsSystemProxy()

            sinon.assert.calledWith(debug, 'Selected proxy URL: <redacted proxy URL>')
            for (const call of debug.getCalls()) {
                assert.ok(!String(call.args[0]).includes('ssw0rd'), String(call.args[0]))
            }
        })

        it('does not log a proxy URL given in full', () => {
            stubRegistry({ ProxyEnable: '0x1', ProxyServer: 'http://alice:s3cret@proxy.example.com:8080' })

            const result = getWindowsSystemProxy()

            assert.strictEqual(result?.proxyUrl, 'http://alice:s3cret@proxy.example.com:8080')
            for (const call of debug.getCalls()) {
                assert.ok(!String(call.args[0]).includes('s3cret'), String(call.args[0]))
            }
        })

        it('does not log a proxy given as a bare host', () => {
            stubRegistry({ ProxyEnable: '0x1', ProxyServer: 'alice:s3cret@proxy.example.com:8080' })

            const result = getWindowsSystemProxy()

            assert.strictEqual(result?.proxyUrl, 'http://alice:s3cret@proxy.example.com:8080')
            for (const call of debug.getCalls()) {
                assert.ok(!String(call.args[0]).includes('s3cret'), String(call.args[0]))
            }
        })

        it('does not put the registry value in the error for an unusable proxy setting', () => {
            stubRegistry({ ProxyEnable: '0x1', ProxyServer: 'socks=alice:s3cret@proxy.example.com:1080' })

            assert.throws(
                () => getWindowsSystemProxy(),
                (error: Error) => !error.message.includes('s3cret') && !error.message.includes('proxy.example.com')
            )
        })

        describe('reg.exe location', () => {
            function getRegCommands(env: Record<string, string>): string[] {
                sinon.stub(process, 'env').value(env)
                stubRegistry({ ProxyEnable: '0x1', ProxyServer: 'proxy.example.com:8080', ProxyOverride: '<local>' })

                assert.strictEqual(getWindowsSystemProxy()?.proxyUrl, 'http://proxy.example.com:8080')

                const spawnSync = childProcess.spawnSync as unknown as sinon.SinonStub
                sinon.assert.callCount(spawnSync, 3)
                return spawnSync.getCalls().map(call => call.args[0])
            }

            it('runs reg.exe by full path under SystemRoot without a shell', () => {
                const commands = getRegCommands({ SystemRoot: 'D:\\WINNT', windir: 'E:\\Windows' })

                assert.deepStrictEqual(commands, Array(3).fill('D:\\WINNT\\System32\\reg.exe'))
                sinon.assert.calledWithExactly(
                    childProcess.spawnSync as unknown as sinon.SinonStub,
                    'D:\\WINNT\\System32\\reg.exe',
                    [
                        'query',
                        'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings',
                        '/v',
                        'ProxyEnable',
                    ],
                    { encoding: 'utf-8' }
                )
            })

            it('uses windir when SystemRoot is not set', () => {
                const commands = getRegCommands({ windir: 'E:\\Windows' })

                assert.deepStrictEqual(commands, Array(3).fill('E:\\Windows\\System32\\reg.exe'))
            })

            it('accepts a drive-letter path with a lower-case drive or forward slashes', () => {
                const commands = getRegCommands({ SystemRoot: 'd:/Windows' })

                assert.deepStrictEqual(commands, Array(3).fill('d:\\Windows\\System32\\reg.exe'))
            })

            for (const [SystemRoot, windir] of [
                ['evil', '.\\evil'],
                ['C:Windows', '\\Windows'],
                ['\\\\server\\share\\Windows', '//server/share/Windows'],
            ]) {
                it(`ignores Windows directories that are not drive-letter paths: ${SystemRoot} and ${windir}`, () => {
                    const commands = getRegCommands({ SystemRoot, windir })

                    assert.deepStrictEqual(commands, Array(3).fill('C:\\Windows\\System32\\reg.exe'))
                })
            }

            it('uses C:\\Windows when no Windows directory is set', () => {
                const commands = getRegCommands({})

                assert.deepStrictEqual(commands, Array(3).fill('C:\\Windows\\System32\\reg.exe'))
            })
        })
    })

    it('can get the Windows system proxy', function () {
        if (process.platform !== 'win32') return this.skip()

        const result = getWindowsSystemProxy()
        assert.ok(result === undefined || (typeof result === 'object' && result !== null))

        if (result) {
            assert.strictEqual(typeof result.proxyUrl, 'string')
            assert.ok(Array.isArray(result.noProxy))
        }
    })

    it('starts System32\\reg.exe on Windows', function () {
        if (process.platform !== 'win32') return this.skip()

        const spawnSync = sinon.spy(childProcess, 'spawnSync') as unknown as sinon.SinonSpy<
            [string, string[], object],
            { error?: Error; status: number | null }
        >
        try {
            // Only the reg.exe calls matter here; an unusable proxy setting on this machine may throw
            getWindowsSystemProxy()
        } catch {}
        sinon.restore()

        sinon.assert.called(spawnSync)
        for (const call of spawnSync.getCalls()) {
            assert.match(call.args[0], /^[A-Za-z]:\\.+\\System32\\reg\.exe$/)
            // A reg.exe that could not be started has an error and a null status; a missing value exits with 1
            assert.strictEqual(call.returnValue.error, undefined)
            assert.strictEqual(typeof call.returnValue.status, 'number')
        }
    })

    it('returns undefined on non-Windows platforms', function () {
        if (process.platform === 'win32') return this.skip()

        const result = getWindowsSystemProxy()
        assert.strictEqual(result, undefined)
    })

    it('handles registry access failure gracefully', function () {
        // This test verifies the function doesn't throw
        assert.doesNotThrow(() => getWindowsSystemProxy())
    })
})
