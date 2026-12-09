import assert from 'assert'
import fs from 'fs'
import os from 'os'
import * as path from 'path'
import sinon from 'sinon'
import { createTempDirPathGetter } from './tempDir'

describe('createTempDirPathGetter', () => {
    afterEach(() => {
        sinon.restore()
    })

    it('returns the unchanged per-user temp folder on Windows without touching it', () => {
        sinon.stub(process, 'platform').value('win32')
        const mkdirSpy = sinon.spy(fs, 'mkdirSync')
        const openSpy = sinon.spy(fs, 'openSync')

        const result = createTempDirPathGetter()()

        assert.strictEqual(result, path.join(os.tmpdir(), 'aws-language-servers'))
        sinon.assert.notCalled(mkdirSpy)
        sinon.assert.notCalled(openSpy)
    })

    // Suite-level skip: these tests use real directories and rely on POSIX modes, owners and symlinks.
    ;(process.platform === 'win32' ? describe.skip : describe)('on POSIX', () => {
        let tempRoot: string
        let uid: number
        let userDir: string
        let warn: sinon.SinonStub
        let getTempDirPath: () => string

        function modeOf(dir: string): number {
            return fs.lstatSync(dir).mode & 0o777
        }

        function assertFallback(result: string, prefix = `aws-language-servers-${uid}-`) {
            assert.strictEqual(path.dirname(result), tempRoot)
            assert.ok(path.basename(result).startsWith(prefix), `${result} should start with ${prefix}`)
            const stats = fs.lstatSync(result)
            assert.ok(stats.isDirectory())
            assert.strictEqual(stats.uid, uid)
            assert.strictEqual(stats.mode & 0o777, 0o700)
        }

        function assertWarnedOnce(text: string) {
            sinon.assert.calledOnce(warn)
            assert.ok(warn.firstCall.args[0].includes(text), `"${warn.firstCall.args[0]}" should include "${text}"`)
        }

        function distinctResults(calls: number): string[] {
            return [...new Set(Array.from({ length: calls }, () => getTempDirPath()))]
        }

        // Makes the per-user name a symlink, so that the getter uses a fallback directory.
        function getFallback(): string {
            fs.symlinkSync(tempRoot, userDir)
            return getTempDirPath()
        }

        beforeEach(() => {
            tempRoot = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'temp-dir-test-')))
            sinon.stub(os, 'tmpdir').returns(tempRoot)
            uid = process.geteuid!()
            userDir = path.join(tempRoot, `aws-language-servers-${uid}`)
            warn = sinon.stub()
            getTempDirPath = createTempDirPathGetter({ warn })
        })

        afterEach(() => {
            sinon.restore()
            // Restore owner access first: rmSync can't empty a directory its owner can't read.
            for (const name of fs.readdirSync(tempRoot)) {
                const entry = path.join(tempRoot, name)
                if (!fs.lstatSync(entry).isSymbolicLink()) fs.chmodSync(entry, 0o700)
            }
            fs.rmSync(tempRoot, { recursive: true, force: true })
        })

        for (const platform of ['linux', 'darwin']) {
            it(`returns a per-user directory under os.tmpdir() on ${platform}`, () => {
                sinon.stub(process, 'platform').value(platform)

                const result = getTempDirPath()

                assert.strictEqual(result, userDir)
                const stats = fs.lstatSync(result)
                assert.ok(stats.isDirectory())
                assert.strictEqual(stats.uid, uid)
                assert.strictEqual(stats.mode & 0o777, 0o700)
                sinon.assert.notCalled(warn)
            })
        }

        it('creates the directory with mode 0o700 regardless of the umask', () => {
            const previousUmask = process.umask(0)
            try {
                assert.strictEqual(getTempDirPath(), userDir)
            } finally {
                process.umask(previousUmask)
            }
            assert.strictEqual(modeOf(userDir), 0o700)
            sinon.assert.notCalled(warn)
        })

        it('creates a missing os.tmpdir() and its missing parents with mode 0o700', () => {
            const missingRoot = path.join(tempRoot, 'a', 'b')
            ;(os.tmpdir as sinon.SinonStub).returns(missingRoot)
            const previousUmask = process.umask(0)
            let result: string
            try {
                result = getTempDirPath()
            } finally {
                process.umask(previousUmask)
            }

            assert.strictEqual(result, path.join(missingRoot, `aws-language-servers-${uid}`))
            for (const dir of [path.join(tempRoot, 'a'), missingRoot, result]) {
                assert.strictEqual(modeOf(dir), 0o700, dir)
            }
        })

        for (const mode of [0o777, 0o770, 0o707]) {
            it(`refuses an existing directory that group or others can write (mode ${mode.toString(8)})`, () => {
                fs.mkdirSync(userDir)
                fs.chmodSync(userDir, mode)
                // Removing write access later would not remove what others added meanwhile.
                fs.symlinkSync(tempRoot, path.join(userDir, 'planted'))

                const result = getTempDirPath()

                assertFallback(result)
                assert.deepStrictEqual(fs.readdirSync(result), [])
                assert.strictEqual(modeOf(userDir), mode)
                assertWarnedOnce(
                    `${userDir} is not safe to use (writable by group or others, mode ${mode.toString(8)})`
                )
            })
        }

        for (const mode of [0o755, 0o750, 0o705]) {
            it(`removes read and search access of group and others (mode ${mode.toString(8)})`, () => {
                fs.mkdirSync(userDir)
                fs.chmodSync(userDir, mode)

                assert.strictEqual(getTempDirPath(), userDir)
                assert.strictEqual(modeOf(userDir), 0o700)
                sinon.assert.calledOnceWithExactly(
                    warn,
                    `Removed group and other access from temp directory ${userDir}`
                )
            })
        }

        it('keeps an existing private directory and its contents', () => {
            fs.mkdirSync(userDir, { mode: 0o700 })
            fs.writeFileSync(path.join(userDir, 'kept.txt'), 'kept')

            assert.strictEqual(getTempDirPath(), userDir)
            assert.strictEqual(fs.readFileSync(path.join(userDir, 'kept.txt'), 'utf8'), 'kept')
            sinon.assert.notCalled(warn)
        })

        it('creates the directory again after a consumer removes it', () => {
            assert.strictEqual(getTempDirPath(), userDir)
            fs.rmSync(userDir, { recursive: true })

            assert.strictEqual(getTempDirPath(), userDir)
            assert.strictEqual(modeOf(userDir), 0o700)
        })

        it('refuses a symlink in place of the directory', () => {
            const target = path.join(tempRoot, 'target')
            fs.mkdirSync(target)
            fs.chmodSync(target, 0o755)
            fs.symlinkSync(target, userDir)

            const result = getTempDirPath()

            assertFallback(result)
            assert.ok(fs.lstatSync(userDir).isSymbolicLink())
            assert.strictEqual(modeOf(target), 0o755)
            assertWarnedOnce(`${userDir} is not safe to use (a symbolic link)`)
        })

        it('refuses a symlink created between the failed open and mkdir', () => {
            const target = path.join(tempRoot, 'target')
            fs.mkdirSync(target)
            const realMkdirSync = fs.mkdirSync
            sinon.stub(fs, 'mkdirSync').callsFake(((dir: fs.PathLike, options?: fs.MakeDirectoryOptions) => {
                if (dir === userDir) fs.symlinkSync(target, userDir)
                return realMkdirSync(dir, options)
            }) as typeof fs.mkdirSync)

            const result = getTempDirPath()

            assertFallback(result)
            assert.ok(fs.lstatSync(userDir).isSymbolicLink())
            assertWarnedOnce(`${userDir} is not safe to use (a symbolic link)`)
        })

        it('refuses a file in place of the directory', () => {
            fs.writeFileSync(userDir, '')

            assertFallback(getTempDirPath())
            assert.ok(fs.lstatSync(userDir).isFile())
            assertWarnedOnce(`${userDir} is not safe to use (not a directory)`)
        })

        it('refuses a directory owned by another user', () => {
            const otherUid = uid + 1
            const otherUserDir = path.join(tempRoot, `aws-language-servers-${otherUid}`)
            // The directory is owned by the test's uid, which is another user for the stubbed effective uid.
            fs.mkdirSync(otherUserDir)
            fs.chmodSync(otherUserDir, 0o755)
            sinon.stub(process, 'geteuid').returns(otherUid)

            const result = getTempDirPath()

            assert.strictEqual(path.dirname(result), tempRoot)
            assert.ok(path.basename(result).startsWith(`aws-language-servers-${otherUid}-`))
            assert.strictEqual(modeOf(result), 0o700)
            assert.strictEqual(modeOf(otherUserDir), 0o755)
            assertWarnedOnce(`${otherUserDir} is not safe to use (owned by uid ${uid})`)
        })

        it('names and checks the directory by the effective uid', () => {
            sinon.stub(process, 'getuid').returns(uid + 1)

            assert.strictEqual(getTempDirPath(), userDir)
            sinon.assert.notCalled(warn)
        })

        it('keeps one fallback directory when the directories it creates are owned by another uid', () => {
            sinon.stub(process, 'getuid').returns(uid + 1)
            sinon.stub(process, 'geteuid').returns(uid + 1)

            const results = distinctResults(5)

            assert.strictEqual(results.length, 1)
            assert.ok(path.basename(results[0]).startsWith(`aws-language-servers-${uid + 1}-`))
            assert.strictEqual(fs.readdirSync(tempRoot).length, 2)
            assertWarnedOnce(`owned by uid ${uid}`)
        })

        it("keeps one fallback directory under a umask that removes the owner's access", function () {
            // Root can open any directory, so the per-user directory would pass the check.
            if (uid === 0) this.skip()
            const previousUmask = process.umask(0o700)
            let results: string[]
            try {
                results = distinctResults(5)
            } finally {
                process.umask(previousUmask)
            }

            assert.strictEqual(results.length, 1)
            assert.ok(path.basename(results[0]).startsWith(`aws-language-servers-${uid}-`))
            assert.strictEqual(fs.readdirSync(tempRoot).length, 2)
            assertWarnedOnce(`${userDir} is not safe to use (EACCES)`)
        })

        it('keeps one fallback directory on a file system that reports mode 0777 for every directory', () => {
            const realLstatSync = fs.lstatSync
            const realFstatSync = fs.fstatSync
            const reportOpenMode = (stats: fs.Stats) => {
                if (stats.isDirectory()) stats.mode = (stats.mode & ~0o777) | 0o777
                return stats
            }
            sinon
                .stub(fs, 'lstatSync')
                .callsFake(((target: fs.PathLike) => reportOpenMode(realLstatSync(target))) as typeof fs.lstatSync)
            sinon
                .stub(fs, 'fstatSync')
                .callsFake(((fd: number) => reportOpenMode(realFstatSync(fd))) as typeof fs.fstatSync)

            const results = distinctResults(5)

            assert.strictEqual(results.length, 1)
            assert.ok(path.basename(results[0]).startsWith(`aws-language-servers-${uid}-`))
            assert.strictEqual(fs.readdirSync(tempRoot).length, 2)
            assertWarnedOnce(`${userDir} is not safe to use (writable by group or others, mode 777)`)
        })

        it('reuses the fallback directory while it is unchanged and never recreates it by name', () => {
            const first = getFallback()
            assert.strictEqual(getTempDirPath(), first)
            sinon.assert.calledOnce(warn)

            fs.rmSync(first, { recursive: true })
            const second = getTempDirPath()

            assert.notStrictEqual(second, first)
            assert.ok(!fs.existsSync(first))
            assertFallback(second)
            sinon.assert.calledTwice(warn)
        })

        const swaps: Record<string, (dir: string, moved: string) => void> = {
            'another directory': dir => fs.mkdirSync(dir, { mode: 0o700 }),
            'a symlink to it': (dir, moved) => fs.symlinkSync(moved, dir),
        }
        for (const [name, swap] of Object.entries(swaps)) {
            it(`replaces a fallback directory that was swapped for ${name}`, () => {
                const first = getFallback()
                // The original stays in place under another name, so the swapped-in entry gets a different inode.
                fs.renameSync(first, `${first}-moved`)
                swap(first, `${first}-moved`)

                const second = getTempDirPath()

                assert.notStrictEqual(second, first)
                assertFallback(second)
                sinon.assert.calledTwice(warn)
            })
        }

        it('replaces a fallback directory that another user now owns', () => {
            const first = getFallback()
            const realLstatSync = fs.lstatSync
            sinon.stub(fs, 'lstatSync').callsFake(((target: fs.PathLike, options?: fs.StatSyncOptions) => {
                const stats = realLstatSync(target, options)
                return target === first ? Object.assign(stats!, { uid: uid + 1 }) : stats
            }) as typeof fs.lstatSync)

            const second = getTempDirPath()

            assert.notStrictEqual(second, first)
            sinon.assert.calledTwice(warn)
        })

        // The stable directory is refused or repaired in these states, so a reused fallback must not be handed out in them.
        for (const mode of [0o777, 0o770, 0o707, 0o755, 0o750, 0o705]) {
            it(`replaces a fallback directory that group or others can now access (mode ${mode.toString(8)})`, () => {
                const first = getFallback()
                fs.chmodSync(first, mode)

                const second = getTempDirPath()

                assert.notStrictEqual(second, first)
                assertFallback(second)
                sinon.assert.calledTwice(warn)
            })
        }

        it('does not go back to a changed fallback directory after replacing it failed', function () {
            // Root can create entries in a directory without write access.
            if (uid === 0) this.skip()
            const first = getFallback()
            fs.chmodSync(first, 0o777)
            fs.chmodSync(tempRoot, 0o500)
            try {
                assert.throws(() => getTempDirPath(), { code: 'EACCES' })
            } finally {
                fs.chmodSync(tempRoot, 0o700)
            }
            fs.chmodSync(first, 0o700)

            assert.notStrictEqual(getTempDirPath(), first)
        })

        it('uses a private directory when the user id is unknown', () => {
            sinon.stub(process, 'geteuid').value(undefined)

            const result = getTempDirPath()

            assertFallback(result, 'aws-language-servers-')
            assert.ok(!fs.existsSync(userDir))
            assertWarnedOnce('the user id is unknown')
        })

        it('logs the reason and adds it to the error when no private directory can be created', () => {
            const file = path.join(tempRoot, 'file')
            fs.writeFileSync(file, '')
            ;(os.tmpdir as sinon.SinonStub).returns(path.join(file, 'sub'))
            const reason = `${path.join(file, 'sub', `aws-language-servers-${uid}`)} is not safe to use (ENOTDIR)`

            assert.throws(
                () => getTempDirPath(),
                (error: NodeJS.ErrnoException) =>
                    error.code === 'ENOTDIR' && error.message.startsWith(`${reason}; ENOTDIR`)
            )
            assertWarnedOnce(reason)
        })

        it('returns the directory when logging fails', () => {
            warn.throws(new Error('Connection closed'))
            fs.mkdirSync(userDir)
            fs.chmodSync(userDir, 0o755)

            assert.strictEqual(getTempDirPath(), userDir)
            assert.strictEqual(modeOf(userDir), 0o700)

            fs.rmSync(userDir, { recursive: true })
            assertFallback(getFallback())
        })
    })
})
