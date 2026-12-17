/*!
 * Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Returns a proxy URL in a form that is safe to log or send in telemetry: scheme, host and port only.
 * Credentials, path and query are left out. A value that does not parse gives '<invalid proxy URL>'.
 * A value whose host is missing, percent-encoded or not the one after the last '@' gives '<redacted proxy URL>'.
 */
export function redactProxyUrl(proxyUrl: string): string {
    let url: URL
    try {
        url = new URL(proxyUrl)
    } catch {
        return '<invalid proxy URL>'
    }
    // A value with no host is not a proxy URL, and a host that still has percent-encoding can hold credentials
    if (!url.host || url.host.includes('%')) {
        return '<redacted proxy URL>'
    }
    // Credentials end at the last '@'. The parser can end them earlier, at a '/', '?', '#' or '\' in a password,
    // and read the rest of the password as the host. Keep the host only if the text after the last '@' gives it too.
    const lastAt = proxyUrl.lastIndexOf('@')
    if (lastAt !== -1 && getHost(`${url.protocol}//${proxyUrl.slice(lastAt + 1)}`) !== url.host) {
        return '<redacted proxy URL>'
    }
    return `${url.protocol}//${url.host}`
}

function getHost(url: string): string | undefined {
    try {
        return new URL(url).host
    } catch {
        return undefined
    }
}
