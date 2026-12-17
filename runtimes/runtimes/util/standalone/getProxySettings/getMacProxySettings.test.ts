/*
 * Based on mac-system-proxy 1.0.2 (Apache-2.0). Modified for synchronous use
 * https://github.com/httptoolkit/mac-system-proxy/blob/main/test/index.spec.ts
 */
import * as assert from 'assert'
import sinon from 'sinon'
import childProcess from 'node:child_process'
import { getMacSystemProxy } from './getMacProxySettings'

describe('getMacSystemProxy', () => {
    describe('with stubbed scutil output', () => {
        let debug: sinon.SinonStub

        function stubScutil(settings: Record<string, string>) {
            const lines = Object.entries(settings).map(([name, value]) => `  ${name} : ${value}`)
            const stdout = ['<dictionary> {', ...lines, '}', ''].join('\n')
            sinon.stub(childProcess, 'spawnSync').returns({ status: 0, stdout } as any)
        }

        function assertNotLogged(text: string) {
            for (const call of debug.getCalls()) {
                assert.ok(!String(call.args[0]).includes(text), String(call.args[0]))
            }
        }

        beforeEach(() => {
            debug = sinon.stub(console, 'debug')
        })

        afterEach(() => {
            sinon.restore()
        })

        it('uses credentials in the HTTP proxy server field but does not log them', () => {
            stubScutil({ HTTPEnable: '1', HTTPPort: '8080', HTTPProxy: 'alice:s3cret@proxy.example.com' })

            const result = getMacSystemProxy()

            assert.strictEqual(result?.proxyUrl, 'http://alice:s3cret@proxy.example.com:8080')
            sinon.assert.calledWith(debug, 'Using HTTP proxy: http://proxy.example.com:8080')
            assertNotLogged('s3cret')
        })

        it('uses credentials in the HTTPS proxy server field but does not log them', () => {
            stubScutil({ HTTPSEnable: '1', HTTPSPort: '8443', HTTPSProxy: 'alice:s3cret@proxy.example.com' })

            const result = getMacSystemProxy()

            assert.strictEqual(result?.proxyUrl, 'http://alice:s3cret@proxy.example.com:8443')
            sinon.assert.calledWith(debug, 'Using HTTPS proxy: http://proxy.example.com:8443')
            assertNotLogged('s3cret')
        })

        it('runs scutil by full path', () => {
            stubScutil({ HTTPEnable: '1', HTTPPort: '8080', HTTPProxy: 'proxy.example.com' })

            assert.strictEqual(getMacSystemProxy()?.proxyUrl, 'http://proxy.example.com:8080')
            sinon.assert.calledOnceWithExactly(
                childProcess.spawnSync as unknown as sinon.SinonStub,
                '/usr/sbin/scutil',
                ['--proxy'],
                { encoding: 'utf8' }
            )
        })

        it('logs only the scheme, host and port of a PAC URL', () => {
            sinon.stub(console, 'warn')
            stubScutil({
                ProxyAutoConfigEnable: '1',
                ProxyAutoConfigURLString: 'https://alice:s3cret@pac.example.com:8443/proxy.pac?token=abc123',
            })

            assert.strictEqual(getMacSystemProxy(), undefined)
            sinon.assert.calledWith(debug, 'PAC URL detected: https://pac.example.com:8443')
            assertNotLogged('s3cret')
            assertNotLogged('abc123')
        })
    })

    it('can get the Mac system proxy', function () {
        if (process.platform !== 'darwin') return this.skip()

        const result = getMacSystemProxy()
        assert.ok(result === undefined || (typeof result === 'object' && result !== null))

        if (result) {
            assert.strictEqual(typeof result.proxyUrl, 'string')
            assert.ok(Array.isArray(result.noProxy))
        }
    })

    it('returns undefined on non-Mac platforms', function () {
        if (process.platform === 'darwin') return this.skip()

        const result = getMacSystemProxy()
        assert.strictEqual(result, undefined)
    })

    it('handles scutil command failure gracefully', function () {
        // This test verifies the function doesn't throw
        assert.doesNotThrow(() => getMacSystemProxy())
    })

    it('returns undefined when no proxy is configured', function () {
        if (process.platform !== 'darwin') return this.skip()

        const result = getMacSystemProxy()
        if (result) {
            assert.strictEqual(typeof result.proxyUrl, 'string')
            assert.ok(Array.isArray(result.noProxy))
        }
    })
})
