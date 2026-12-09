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
