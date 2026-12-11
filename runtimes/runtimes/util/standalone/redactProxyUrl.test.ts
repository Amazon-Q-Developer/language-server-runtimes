/*!
 * Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
 * SPDX-License-Identifier: Apache-2.0
 */

import { strict as assert } from 'node:assert'
import { redactProxyUrl } from './redactProxyUrl'

describe('redactProxyUrl', () => {
    it('keeps the scheme, host and port of a proxy URL without credentials', () => {
        assert.strictEqual(redactProxyUrl('https://proxy'), 'https://proxy')
        assert.strictEqual(redactProxyUrl('http://proxy.example.com:8080'), 'http://proxy.example.com:8080')
        assert.strictEqual(
            redactProxyUrl('http://proxy.example.com:8080/path?token=abc'),
            'http://proxy.example.com:8080'
        )
    })

    it('removes credentials from the URL', () => {
        for (const [input, expected] of [
            ['http://alice:s3cret@proxy.example.com:8080', 'http://proxy.example.com:8080'],
            ['http://alice:s3cret%40pass@proxy.example.com:8080', 'http://proxy.example.com:8080'],
            ['http://alice:s3cret@pass@proxy.example.com:8080', 'http://proxy.example.com:8080'],
            ['http://:s3cret@proxy.example.com:8080', 'http://proxy.example.com:8080'],
            ['http://alice@proxy.example.com:8080', 'http://proxy.example.com:8080'],
            ['socks5://alice:s3cret@proxy.example.com:1080', 'socks5://proxy.example.com:1080'],
        ]) {
            assert.strictEqual(redactProxyUrl(input), expected, input)
        }
    })

    it('does not return any part of a value with credentials the URL parser cannot separate', () => {
        for (const input of [
            'http://alice:12/s3cret@proxy.example.com:8080',
            'http://alice:12?s3cret@proxy.example.com',
            'alice:s3cret@proxy.example.com:8080',
            'alice:s3cret@',
        ]) {
            assert.strictEqual(redactProxyUrl(input), '<redacted proxy URL>', input)
        }
    })

    it('does not return part of a password as the host', () => {
        for (const input of [
            'http://alice:P@ssw0rd#1@proxy.example.com:8080',
            'http://alice:p@ss/word@proxy.example.com:8080',
            'http://alice:p@ss/word@proxy.example.com:8080/..',
            'http://alice:p@ss?word@proxy.example.com:8080',
            'http://alice:p@ss\\word@proxy.example.com:8080',
            'http://alice@corp.example:123/abc@proxy.example.com:8080',
            'http://alice:x@proxy.example.com:1234/y@proxy.example.com:8080',
        ]) {
            assert.strictEqual(redactProxyUrl(input), '<redacted proxy URL>', input)
        }
    })

    it('keeps the host the parser normalizes', () => {
        assert.strictEqual(redactProxyUrl('http://alice:s3cret@PROXY.Example.com:80'), 'http://proxy.example.com')
        assert.strictEqual(redactProxyUrl('http://alice:s3cret@[::1]:8080/'), 'http://[::1]:8080')
    })

    it('does not echo a value that is not a URL', () => {
        assert.strictEqual(redactProxyUrl('not a url with s3cret'), '<invalid proxy URL>')
    })

    it('does not echo a value with no host or with a percent-encoded host', () => {
        for (const input of [
            'proxy.example.com:8080',
            'alice:s3cret',
            'alice:s3cret%40proxy.example.com:8080',
            'socks5://alice%3As3cret%40proxy.example.com:1080',
        ]) {
            assert.strictEqual(redactProxyUrl(input), '<redacted proxy URL>', input)
        }
    })
})
