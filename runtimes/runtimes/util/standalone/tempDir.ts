import { closeSync, constants, fchmodSync, fstatSync, lstatSync, mkdirSync, mkdtempSync, openSync } from 'fs'
import * as os from 'os'
import * as path from 'path'
import { Logging } from '../../../server-interface/logging'

const TEMP_DIR_NAME = 'aws-language-servers'

type WarnLogger = Pick<Logging, 'warn'>

// A directory as `lstat` saw it right after this getter created it.
type CreatedDirectory = { path: string; dev: number; ino: number; uid: number; mode: number }

function warn(logging: WarnLogger | undefined, message: string): void {
    try {
        logging?.warn(message)
    } catch {
        // Logging must not change the returned path.
    }
}

// Flags that make the open fail on a symlink or a non-directory, so the checks see the directory itself at the time of
// the call. Undefined where the platform lacks either flag, since the open would then follow a symlink.
function directoryOpenFlags(): number | undefined {
    const { O_RDONLY, O_DIRECTORY, O_NOFOLLOW } = constants
    return O_DIRECTORY && O_NOFOLLOW ? O_RDONLY | O_DIRECTORY | O_NOFOLLOW : undefined
}

// Creates `dir` and any missing parents with mode 0o700, less the umask, if it is missing, and sets the mode of an
// existing one to 0o700 if group or others can read or search it. Returns why `dir` can't be used, or undefined once it
// is a directory owned by `uid` that group and others can't access.
function ensurePrivateDirectory(
    dir: string,
    flags: number,
    uid: number,
    logging: WarnLogger | undefined
): string | undefined {
    let fd: number
    try {
        fd = openSync(dir, flags)
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') return describeEntry(dir, error)
        try {
            mkdirSync(dir, { recursive: true, mode: 0o700 })
            // Another user may have created the name since the failed open, so check what is there now.
            fd = openSync(dir, flags)
        } catch (error) {
            return describeEntry(dir, error)
        }
    }
    try {
        const stats = fstatSync(fd)
        if (stats.uid !== uid) return `owned by uid ${stats.uid}`
        // Others may have added entries while they could write here; removing their access would keep those entries.
        if ((stats.mode & 0o022) !== 0) return `writable by group or others, mode ${(stats.mode & 0o777).toString(8)}`
        if ((stats.mode & 0o055) !== 0) {
            fchmodSync(fd, 0o700)
            warn(logging, `Set mode 700 on temp directory ${dir}`)
        }
        return undefined
    } catch (error) {
        return describeError(error)
    } finally {
        closeSync(fd)
    }
}

// Names what is in place of a directory that can't be opened: the open reports a symlink as ELOOP or ENOTDIR.
function describeEntry(dir: string, error: unknown): string {
    try {
        const stats = lstatSync(dir)
        if (stats.isSymbolicLink()) return 'a symbolic link'
        if (!stats.isDirectory()) return 'not a directory'
    } catch {
        // Report the open error instead.
    }
    return describeError(error)
}

function describeError(error: unknown): string {
    return (error as NodeJS.ErrnoException)?.code ?? String(error)
}

// True while `created` still looks as it did when this getter made it: a directory, not a symlink, with the same
// inode, owner and mode. Comparing with the recorded mode rather than 0o700 means a umask that removed the owner's
// access, an owner other than the effective uid, or a file system that reports fixed modes can't make every call
// create a new directory, while any later mode change, such as one that lets group or others in, replaces it.
function isUnchanged(created: CreatedDirectory): boolean {
    try {
        const stats = lstatSync(created.path)
        return (
            stats.isDirectory() &&
            stats.dev === created.dev &&
            stats.ino === created.ino &&
            stats.uid === created.uid &&
            stats.mode === created.mode
        )
    } catch {
        return false
    }
}

/**
 * Creates the `workspace.fs.getTempDirPath` implementation of the standalone runtime.
 *
 * Windows: `<os.tmpdir()>\aws-language-servers`. `os.tmpdir()` is normally the per-user `%TEMP%`. The directory is
 * neither created nor checked.
 * Other platforms: `<os.tmpdir()>/aws-language-servers-<euid>`, created with any missing parents with mode 0o700, less
 * the umask, and checked on every call. An existing directory that group or others can read or search gets mode 0o700.
 * A symlink, a non-directory, a directory owned by another user, and a directory that group or others can write (they
 * may have added entries) are refused: the call then logs a warning and returns a new private directory from `mkdtemp`
 * (`aws-language-servers-<euid>-XXXXXX`), which later calls reuse while it is unchanged.
 * The checks hold at the time of the call. They rely on `os.tmpdir()` being sticky or private to the user, since
 * anyone who can rename entries in it can swap the directory afterwards.
 *
 * On macOS `os.tmpdir()` is the per-user `$TMPDIR` under `/var/folders`. Docker Desktop now shares `/var/folders` with
 * containers by default, so the `/tmp` workaround for aws/aws-toolkit-vscode#240 is no longer needed. The path is
 * long, so a consumer that needs a short path, such as for a Unix socket, should use another directory.
 *
 * @throws The `mkdtemp` error, with the reason for the new directory added to its message, when no private directory
 * can be created in `os.tmpdir()`.
 */
export function createTempDirPathGetter(logging?: WarnLogger): () => string {
    let fallback: CreatedDirectory | undefined

    return () => {
        if (process.platform === 'win32') {
            return path.join(os.tmpdir(), TEMP_DIR_NAME)
        }

        // The effective uid owns the directories this process creates.
        const uid = process.geteuid?.()
        const userDirName = uid === undefined ? TEMP_DIR_NAME : `${TEMP_DIR_NAME}-${uid}`
        const flags = directoryOpenFlags()
        let problem: string
        if (uid === undefined) {
            problem = 'the user id is unknown'
        } else if (flags === undefined) {
            problem = 'the platform lacks the O_DIRECTORY or O_NOFOLLOW open flag'
        } else {
            const dir = path.join(os.tmpdir(), userDirName)
            const dirProblem = ensurePrivateDirectory(dir, flags, uid, logging)
            if (dirProblem === undefined) return dir
            problem = `${dir} is not safe to use (${dirProblem})`
        }

        // A fallback that is gone or changed is never used again or recreated by name: others may have claimed the name
        // or added entries.
        if (fallback === undefined || !isUnchanged(fallback)) {
            fallback = undefined
            warn(logging, `Creating a private temp directory because ${problem}`)
            try {
                const dir = mkdtempSync(path.join(os.tmpdir(), `${userDirName}-`))
                const stats = lstatSync(dir)
                fallback = { path: dir, dev: stats.dev, ino: stats.ino, uid: stats.uid, mode: stats.mode }
            } catch (error) {
                if (error instanceof Error) error.message = `${problem}; ${error.message}`
                throw error
            }
        }
        return fallback.path
    }
}
