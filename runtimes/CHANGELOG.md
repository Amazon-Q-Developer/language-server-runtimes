# Changelog

## [0.3.23](https://github.com/Amazon-Q-Developer/language-server-runtimes/compare/language-server-runtimes/v0.3.22...language-server-runtimes/v0.3.23) (2026-12-17)


### Bug Fixes

* **runtimes:** extend encryption to identity management requests ([689124b](https://github.com/Amazon-Q-Developer/language-server-runtimes/commit/689124bdd78da8371b41467138b4f9951b3aeaae))
* **runtimes:** harden agent tool registration ([689124b](https://github.com/Amazon-Q-Developer/language-server-runtimes/commit/689124bdd78da8371b41467138b4f9951b3aeaae))
* **runtimes:** harden proxy URL handling in telemetry and logs ([689124b](https://github.com/Amazon-Q-Developer/language-server-runtimes/commit/689124bdd78da8371b41467138b4f9951b3aeaae))
* **runtimes:** harden system proxy detection ([689124b](https://github.com/Amazon-Q-Developer/language-server-runtimes/commit/689124bdd78da8371b41467138b4f9951b3aeaae))
* **runtimes:** harden workspace folder matching ([689124b](https://github.com/Amazon-Q-Developer/language-server-runtimes/commit/689124bdd78da8371b41467138b4f9951b3aeaae))
* **runtimes:** tighten credential update handling ([689124b](https://github.com/Amazon-Q-Developer/language-server-runtimes/commit/689124bdd78da8371b41467138b4f9951b3aeaae))
* **runtimes:** use a per-user temp directory outside Windows ([689124b](https://github.com/Amazon-Q-Developer/language-server-runtimes/commit/689124bdd78da8371b41467138b4f9951b3aeaae))

## [0.3.22](https://github.com/Amazon-Q-Developer/language-server-runtimes/compare/language-server-runtimes/v0.3.21...language-server-runtimes/v0.3.22) (2026-10-13)


### Features

* **runtimes:** add checked workspace file operations ([#784](https://github.com/Amazon-Q-Developer/language-server-runtimes/issues/784)) ([f1d4015](https://github.com/Amazon-Q-Developer/language-server-runtimes/commit/f1d4015dc0350388ed34df32c4fa18122bd79ab1))

## [0.3.21](https://github.com/Amazon-Q-Developer/language-server-runtimes/compare/language-server-runtimes/v0.3.20...language-server-runtimes/v0.3.21) (2026-08-17)


### Features

* notify servers when credentials are updated ([#779](https://github.com/Amazon-Q-Developer/language-server-runtimes/issues/779)) ([adc989a](https://github.com/Amazon-Q-Developer/language-server-runtimes/commit/adc989aab7e7d293b2f46f99e9737bf7981395cc))

## [0.3.20](https://github.com/Amazon-Q-Developer/language-server-runtimes/compare/language-server-runtimes/v0.3.19...language-server-runtimes/v0.3.20) (2026-08-13)


### Bug Fixes

* update repository URLs to the Amazon-Q-Developer org ([#775](https://github.com/Amazon-Q-Developer/language-server-runtimes/issues/775)) ([d11ff5c](https://github.com/Amazon-Q-Developer/language-server-runtimes/commit/d11ff5cfd3f4bfb778ef72965265f9de68030c78))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.65 to ^0.1.66

## [0.3.19](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.18...language-server-runtimes/v0.3.19) (2026-07-02)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.64 to ^0.1.65

## [0.3.18](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.17...language-server-runtimes/v0.3.18) (2026-06-30)


### Bug Fixes

* use Node16 moduleResolution to support modern package exports maps ([#761](https://github.com/aws/language-server-runtimes/issues/761)) ([576ff36](https://github.com/aws/language-server-runtimes/commit/576ff366b29fb06b2d468884145a45c5176527bd))

## [0.3.17](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.16...language-server-runtimes/v0.3.17) (2026-04-28)


### Bug Fixes

* dummy commit to trigger release-please ([#750](https://github.com/aws/language-server-runtimes/issues/750)) ([ee03545](https://github.com/aws/language-server-runtimes/commit/ee03545c1e4d0a1d530fc59563de526e9d36433a))

## [0.3.16](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.15...language-server-runtimes/v0.3.16) (2026-04-02)


### Features

* delegate lsp to handle context command filtering ([#743](https://github.com/aws/language-server-runtimes/issues/743)) ([8836c33](https://github.com/aws/language-server-runtimes/commit/8836c335180c13142b6789637cc5f3915e4a5475))
* delegate lsp to handle context command filtering ([#745](https://github.com/aws/language-server-runtimes/issues/745)) ([2c7174a](https://github.com/aws/language-server-runtimes/commit/2c7174a53ef792021c2d070867d87efe5ae2f7a8))


### Bug Fixes

* bump node-forge to ^1.4.0 to resolve CVEs ([#746](https://github.com/aws/language-server-runtimes/issues/746)) ([c1cd1a4](https://github.com/aws/language-server-runtimes/commit/c1cd1a49775b188bd892540e11126b6dfe907dd3))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.63 to ^0.1.64

## [0.3.15](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.14...language-server-runtimes/v0.3.15) (2026-03-09)


### Bug Fixes

* **runtimes:** replace mac-ca with native macOS certificate reading ([#736](https://github.com/aws/language-server-runtimes/issues/736)) ([134d721](https://github.com/aws/language-server-runtimes/commit/134d72158f73d2cd3614bf39fa24ad6ed9c9da0e))
* **runtimes:** replace registry-js with native reg query to remove vu… ([#737](https://github.com/aws/language-server-runtimes/issues/737)) ([a92164a](https://github.com/aws/language-server-runtimes/commit/a92164a65c105866aa6664af6420cf2443c9039c))

## [0.3.14](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.13...language-server-runtimes/v0.3.14) (2026-02-12)


### Bug Fixes

* override undici to ^7.0.0 ([#734](https://github.com/aws/language-server-runtimes/issues/734)) ([69d984f](https://github.com/aws/language-server-runtimes/commit/69d984f4c4134927f71b86cd2bfff088542ddba5))

## [0.3.13](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.12...language-server-runtimes/v0.3.13) (2026-01-23)


### Bug Fixes

* atx bearer no longers update credential metadata ([#732](https://github.com/aws/language-server-runtimes/issues/732)) ([8b03630](https://github.com/aws/language-server-runtimes/commit/8b03630cce84bf145ac4cd7dadec88698c83bba5))

## [0.3.12](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.11...language-server-runtimes/v0.3.12) (2025-12-19)


### Reverts

* pr 719 as dependency change cause unexpected network issue on windows machine  ([#729](https://github.com/aws/language-server-runtimes/issues/729)) ([3987770](https://github.com/aws/language-server-runtimes/commit/3987770c5870d049cb5eb549dbe6a45175946798))

## [0.3.11](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.10...language-server-runtimes/v0.3.11) (2025-12-12)


### Bug Fixes

* more logging for SSL certificates ([#727](https://github.com/aws/language-server-runtimes/issues/727)) ([98aaaa3](https://github.com/aws/language-server-runtimes/commit/98aaaa3f28ef134eb737292a11e2cbc25184db7b))

## [0.3.10](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.9...language-server-runtimes/v0.3.10) (2025-12-08)


### Bug Fixes

* cve ([#719](https://github.com/aws/language-server-runtimes/issues/719)) ([90597c2](https://github.com/aws/language-server-runtimes/commit/90597c209287640aeae34be4f5dbae35787c6e45))

## [0.3.9](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.8...language-server-runtimes/v0.3.9) (2025-11-25)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.62 to ^0.1.63

## [0.3.8](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.7...language-server-runtimes/v0.3.8) (2025-11-24)


### Bug Fixes

* updating atxCredentialProvider accessible in server ([#718](https://github.com/aws/language-server-runtimes/issues/718)) ([a0b50d4](https://github.com/aws/language-server-runtimes/commit/a0b50d40340a41724ab5cb14371bff869e7e234e))

## [0.3.7](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.6...language-server-runtimes/v0.3.7) (2025-11-20)


### Features

* adding support for alternate bearer token ([#715](https://github.com/aws/language-server-runtimes/issues/715)) ([2ae27f3](https://github.com/aws/language-server-runtimes/commit/2ae27f3ee6da4666fb1be6168bd14634705c3305))

## [0.3.6](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.5...language-server-runtimes/v0.3.6) (2025-11-11)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.61 to ^0.1.62

## [0.3.5](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.4...language-server-runtimes/v0.3.5) (2025-11-07)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.60 to ^0.1.61

## [0.3.4](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.3...language-server-runtimes/v0.3.4) (2025-11-04)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.59 to ^0.1.60

## [0.3.3](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.2...language-server-runtimes/v0.3.3) (2025-10-31)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.58 to ^0.1.59

## [0.3.2](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.1...language-server-runtimes/v0.3.2) (2025-10-30)


### Bug Fixes

* CI builds failing due to proxyquire incompatibility with Node.js 24 ([#700](https://github.com/aws/language-server-runtimes/issues/700)) ([1e6bcab](https://github.com/aws/language-server-runtimes/commit/1e6bcabddf0634cea231fc7441511dab6c0431f7))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.57 to ^0.1.58

## [0.3.1](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.3.0...language-server-runtimes/v0.3.1) (2025-10-01)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.56 to ^0.1.57

## [0.3.0](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.129...language-server-runtimes/v0.3.0) (2025-09-19)


### ⚠ BREAKING CHANGES

* removed v2 SDK support, updated to v3-only APIs

### Features

* migrate from AWS SDK v2 to v3 ([#685](https://github.com/aws/language-server-runtimes/issues/685)) ([66a6c6d](https://github.com/aws/language-server-runtimes/commit/66a6c6dd45ee684965208cbb4e2df505c9063e9f))

## [0.2.129](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.128...language-server-runtimes/v0.2.129) (2025-09-12)


### Features

* add 'external_idp' as a sso connection type ([#679](https://github.com/aws/language-server-runtimes/issues/679)) ([fb0b452](https://github.com/aws/language-server-runtimes/commit/fb0b4529c72d568fbf0ca212235425f52e2fd825))

## [0.2.128](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.127...language-server-runtimes/v0.2.128) (2025-09-04)


### Features

* add supplemental context api ([#672](https://github.com/aws/language-server-runtimes/issues/672)) ([04e6cb4](https://github.com/aws/language-server-runtimes/commit/04e6cb490c0e53ed054641605177971101b95af1))

## [0.2.127](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.126...language-server-runtimes/v0.2.127) (2025-08-21)


### Bug Fixes

* initialize telemetry asynchronously without blocking ([#666](https://github.com/aws/language-server-runtimes/issues/666)) ([28ee764](https://github.com/aws/language-server-runtimes/commit/28ee7640dab43b42d320753cd7837995009162ee))

## [0.2.126](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.125...language-server-runtimes/v0.2.126) (2025-08-18)


### Bug Fixes

* skip PAC URLs in macOS proxy detection ([#664](https://github.com/aws/language-server-runtimes/issues/664)) ([92fb02d](https://github.com/aws/language-server-runtimes/commit/92fb02d1d4c6aedb7b59b042b8d10e54bb750d92))

## [0.2.125](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.124...language-server-runtimes/v0.2.125) (2025-08-12)


### Bug Fixes

* add file context override for inline completion ([#660](https://github.com/aws/language-server-runtimes/issues/660)) ([f6f0da8](https://github.com/aws/language-server-runtimes/commit/f6f0da86e935c148c357852a15f43e56c2a7ba44))

## [0.2.124](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.123...language-server-runtimes/v0.2.124) (2025-08-12)


### Features

* add diagnostic checking and workspace file opening support ([#658](https://github.com/aws/language-server-runtimes/issues/658)) ([1013f32](https://github.com/aws/language-server-runtimes/commit/1013f32172c942e5598f8fddcbfe8d6f0836da9f))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.55 to ^0.1.56

## [0.2.123](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.122...language-server-runtimes/v0.2.123) (2025-08-07)


### Bug Fixes

* refactor auto-discovery for OS proxy settings ([#654](https://github.com/aws/language-server-runtimes/issues/654)) ([e1b033f](https://github.com/aws/language-server-runtimes/commit/e1b033f9785862ca2fbb956ba6b1436176672b71))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.54 to ^0.1.55

## [0.2.122](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.121...language-server-runtimes/v0.2.122) (2025-08-05)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.53 to ^0.1.54

## [0.2.121](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.120...language-server-runtimes/v0.2.121) (2025-08-01)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.52 to ^0.1.53

## [0.2.120](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.119...language-server-runtimes/v0.2.120) (2025-08-01)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.51 to ^0.1.52

## [0.2.119](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.118...language-server-runtimes/v0.2.119) (2025-08-01)


### Bug Fixes

* add open tab params to inline completion protocol  ([#645](https://github.com/aws/language-server-runtimes/issues/645)) ([56c9fe0](https://github.com/aws/language-server-runtimes/commit/56c9fe01cca4aacfc15e3a8116a44b72ad10d43a))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.50 to ^0.1.51

## [0.2.118](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.117...language-server-runtimes/v0.2.118) (2025-07-31)


### Features

* **types:** introduce new completion API for edits suggestion ([#635](https://github.com/aws/language-server-runtimes/issues/635)) ([26ecf77](https://github.com/aws/language-server-runtimes/commit/26ecf770be41b2fa12b9255b446a498c7c209e49))

## [0.2.117](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.116...language-server-runtimes/v0.2.117) (2025-07-31)


### Bug Fixes

* add open tab params to inline completion protocol ([#638](https://github.com/aws/language-server-runtimes/issues/638)) ([fcdf0ac](https://github.com/aws/language-server-runtimes/commit/fcdf0ac24561e32ce079a568b65f9df534e8a140))
* improve diffs array error msg ([#639](https://github.com/aws/language-server-runtimes/issues/639)) ([10b0371](https://github.com/aws/language-server-runtimes/commit/10b037133608610e2edf2b1c4b752b09f3b74580))
* replace path.basename with custom browser-safe implementation ([#636](https://github.com/aws/language-server-runtimes/issues/636)) ([a2b8532](https://github.com/aws/language-server-runtimes/commit/a2b8532e5db15615f7aa0349f4cca8835716e85b))

## [0.2.116](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.115...language-server-runtimes/v0.2.116) (2025-07-24)


### Features

* add endpoint override option for easier dev setup ([#633](https://github.com/aws/language-server-runtimes/issues/633)) ([835e7aa](https://github.com/aws/language-server-runtimes/commit/835e7aac5db7068c711a04b41242e73fc5edc828))

## [0.2.115](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.114...language-server-runtimes/v0.2.115) (2025-07-22)


### Features

* **types:** add a feature flag support for show logs ([#631](https://github.com/aws/language-server-runtimes/issues/631)) ([eec091e](https://github.com/aws/language-server-runtimes/commit/eec091eb7354eedae27fd623d379107f4d4e3196))

## [0.2.114](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.113...language-server-runtimes/v0.2.114) (2025-07-22)


### Features

* **types:** enable show logs feature ([#629](https://github.com/aws/language-server-runtimes/issues/629)) ([7f2814f](https://github.com/aws/language-server-runtimes/commit/7f2814fc405ab02f2cbdb878eb3105170704d75e))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.49 to ^0.1.50

## [0.2.113](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.112...language-server-runtimes/v0.2.113) (2025-07-18)


### Reverts

* revert: subscription details protocols [#620](https://github.com/aws/language-server-runtimes/issues/620) ([#623](https://github.com/aws/language-server-runtimes/issues/623))" ([#625](https://github.com/aws/language-server-runtimes/issues/625)) ([5f9062c](https://github.com/aws/language-server-runtimes/commit/5f9062c3ea831bb02fa04eef364b26892e9f4047))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.48 to ^0.1.49

## [0.2.112](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.111...language-server-runtimes/v0.2.112) (2025-07-17)


### Reverts

* subscription details protocols [#620](https://github.com/aws/language-server-runtimes/issues/620) ([#623](https://github.com/aws/language-server-runtimes/issues/623)) ([9cec0d7](https://github.com/aws/language-server-runtimes/commit/9cec0d7a3ce9001a1ef7f0b3c72a624a1c8919b3))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.47 to ^0.1.48

## [0.2.111](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.110...language-server-runtimes/v0.2.111) (2025-07-17)


### Features

* **runtimes:** add handlers for IAM and STS credentials management ([#599](https://github.com/aws/language-server-runtimes/issues/599)) ([6276983](https://github.com/aws/language-server-runtimes/commit/6276983b2372e4c46dcb7fd5f8bf80e92bb163d2))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.46 to ^0.1.47

## [0.2.110](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.109...language-server-runtimes/v0.2.110) (2025-07-17)


### Features

* subscription details protocols ([#620](https://github.com/aws/language-server-runtimes/issues/620)) ([ebc2dbb](https://github.com/aws/language-server-runtimes/commit/ebc2dbbf89b8a3aaa444210c2ebb3df353d7b217))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.45 to ^0.1.46

## [0.2.109](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.108...language-server-runtimes/v0.2.109) (2025-07-16)


### Bug Fixes

* add document change params ([#618](https://github.com/aws/language-server-runtimes/issues/618)) ([76d258f](https://github.com/aws/language-server-runtimes/commit/76d258f833a7b3a94350a60fafe7688a1c87198c))

## [0.2.108](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.107...language-server-runtimes/v0.2.108) (2025-07-15)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.44 to ^0.1.45

## [0.2.107](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.106...language-server-runtimes/v0.2.107) (2025-07-14)


### Bug Fixes

* log uncaughtException errors directly to stderr ([#612](https://github.com/aws/language-server-runtimes/issues/612)) ([a4648ea](https://github.com/aws/language-server-runtimes/commit/a4648ea96eeb389d558f05b926e51c1b4e03a2b2))

## [0.2.106](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.105...language-server-runtimes/v0.2.106) (2025-07-14)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.43 to ^0.1.44

## [0.2.105](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.104...language-server-runtimes/v0.2.105) (2025-07-09)


### Reverts

* refactor auto-discovery for OS proxy settings ([#595](https://github.com/aws/language-server-runtimes/issues/595))" ([#604](https://github.com/aws/language-server-runtimes/issues/604)) ([2bc289e](https://github.com/aws/language-server-runtimes/commit/2bc289eac95b5fb01e9383754f7c73234c9616ef))

## [0.2.104](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.103...language-server-runtimes/v0.2.104) (2025-07-08)


### Bug Fixes

* **runtimes:** timeout for exiting to emit logs ([#602](https://github.com/aws/language-server-runtimes/issues/602)) ([0a062a3](https://github.com/aws/language-server-runtimes/commit/0a062a38854213ebe8ed388dc42c37ec65682473))

## [0.2.103](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.102...language-server-runtimes/v0.2.103) (2025-07-07)


### Bug Fixes

* refactor auto-discovery for OS proxy settings ([#595](https://github.com/aws/language-server-runtimes/issues/595)) ([0e68235](https://github.com/aws/language-server-runtimes/commit/0e682359479e8f099447adac3105658b7a0f8b50))

## [0.2.102](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.101...language-server-runtimes/v0.2.102) (2025-07-01)


### Features

* add listAvailableModels request method ([#593](https://github.com/aws/language-server-runtimes/issues/593)) ([0d9d557](https://github.com/aws/language-server-runtimes/commit/0d9d55751bd977e82ded0906d31dbfd8bf027893))


### Bug Fixes

* avoid duplicate url with forward slash in the end ([#592](https://github.com/aws/language-server-runtimes/issues/592)) ([ac2eb62](https://github.com/aws/language-server-runtimes/commit/ac2eb62d3d3ad50a2f8092a5649db087e784fa81))
* onDidSaveTextDocument routing ([#590](https://github.com/aws/language-server-runtimes/issues/590)) ([3660267](https://github.com/aws/language-server-runtimes/commit/36602670b42d4db2ff33e565819dba411b5256de))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.42 to ^0.1.43

## [0.2.101](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.100...language-server-runtimes/v0.2.101) (2025-06-26)


### Bug Fixes

* remove duplicate uri of workspace paths sent by VS ([#585](https://github.com/aws/language-server-runtimes/issues/585)) ([aed6187](https://github.com/aws/language-server-runtimes/commit/aed61874f7698ec5d094945da70dac5d5471112a))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.41 to ^0.1.42

## [0.2.100](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.99...language-server-runtimes/v0.2.100) (2025-06-25)


### Bug Fixes

* add methods to fetch builtIn and builtInWrite tools ([#581](https://github.com/aws/language-server-runtimes/issues/581)) ([aa914a7](https://github.com/aws/language-server-runtimes/commit/aa914a74821e36104635865c4f0dff2973d6ced4))
* improve tool input validation logic to return specific error message ([#578](https://github.com/aws/language-server-runtimes/issues/578)) ([5923cf8](https://github.com/aws/language-server-runtimes/commit/5923cf8e711877ede03ecc761085f11b6ab66d4b))

## [0.2.99](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.98...language-server-runtimes/v0.2.99) (2025-06-20)


### Bug Fixes

* **runtimes:** fix protocol/lsp circular dependency ([#573](https://github.com/aws/language-server-runtimes/issues/573)) ([2231db0](https://github.com/aws/language-server-runtimes/commit/2231db070e0429adc11cf872a7f7046ffdc8207d))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.40 to ^0.1.41

## [0.2.98](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.97...language-server-runtimes/v0.2.98) (2025-06-18)


### Features

* **types:** add protocol for open file dialog for import image as context ([#564](https://github.com/aws/language-server-runtimes/issues/564)) ([8c9cac7](https://github.com/aws/language-server-runtimes/commit/8c9cac765137ca9f3ab08d6a79e6edac768f2c04))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.39 to ^0.1.40

## [0.2.97](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.96...language-server-runtimes/v0.2.97) (2025-06-16)


### Reverts

* revert add support for pinned context and rules ([ea7d98f](https://github.com/aws/language-server-runtimes/commit/ea7d98fe3f9037670b9c5e5b7f19721a8b056b5e))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.38 to ^0.1.39

## [0.2.96](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.95...language-server-runtimes/v0.2.96) (2025-06-12)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.37 to ^0.1.38

## [0.2.95](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.94...language-server-runtimes/v0.2.95) (2025-06-10)


### Bug Fixes

* align proxy detection with Node.js CLI behavior in Windows ([#562](https://github.com/aws/language-server-runtimes/issues/562)) ([90aa4d3](https://github.com/aws/language-server-runtimes/commit/90aa4d357123813caf17e94b0c1780d09eec4d5f))

## [0.2.94](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.93...language-server-runtimes/v0.2.94) (2025-06-10)


### Bug Fixes

* resolve Windows issue with system proxy detection ([#560](https://github.com/aws/language-server-runtimes/issues/560)) ([e59a220](https://github.com/aws/language-server-runtimes/commit/e59a2202c6c8f7a15b38c36c4eebeedfc56b70d3))

## [0.2.93](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.92...language-server-runtimes/v0.2.93) (2025-06-10)


### Features

* **runtimes:** add auto-discovery for OS proxy settings ([#553](https://github.com/aws/language-server-runtimes/issues/553)) ([d3e961a](https://github.com/aws/language-server-runtimes/commit/d3e961abccd0421a6937f8b60708b81cac310aa4))

## [0.2.92](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.91...language-server-runtimes/v0.2.92) (2025-06-10)


### Features

* add support for pinned context and rules ([#548](https://github.com/aws/language-server-runtimes/issues/548)) ([6606dcc](https://github.com/aws/language-server-runtimes/commit/6606dcc0a908eff03fbeaadba6dbfda900472d2f))


### Bug Fixes

* syntax errors on some Mac builds and flaky Darwin test ([#550](https://github.com/aws/language-server-runtimes/issues/550)) ([687ec5a](https://github.com/aws/language-server-runtimes/commit/687ec5a8d50129e29e517802cf60f101b66b8d6f))


### Reverts

* add support for pinned context and rules ([#548](https://github.com/aws/language-server-runtimes/issues/548))" ([#558](https://github.com/aws/language-server-runtimes/issues/558)) ([ce49c30](https://github.com/aws/language-server-runtimes/commit/ce49c301cfae32fcdf396d2fb85d9f6edb8016b2))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.36 to ^0.1.37

## [0.2.91](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.90...language-server-runtimes/v0.2.91) (2025-06-02)


### Bug Fixes

* use logging instead of lspConsole ([#545](https://github.com/aws/language-server-runtimes/issues/545)) ([bcd5ef9](https://github.com/aws/language-server-runtimes/commit/bcd5ef90addf15b9c83ca24b9af68919bfeb6c48))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.35 to ^0.1.36

## [0.2.90](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.89...language-server-runtimes/v0.2.90) (2025-05-30)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.34 to ^0.1.35

## [0.2.89](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.88...language-server-runtimes/v0.2.89) (2025-05-30)


### Features

* enable operational telemetry ([#539](https://github.com/aws/language-server-runtimes/issues/539)) ([f49206f](https://github.com/aws/language-server-runtimes/commit/f49206f8c6e10c4a408c96359adb6165122273f6))


### Bug Fixes

* add aws-sdk to dependencies ([#535](https://github.com/aws/language-server-runtimes/issues/535)) ([d8890a6](https://github.com/aws/language-server-runtimes/commit/d8890a6b6add4a4485e40ad7bc2de41f32045d14))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.33 to ^0.1.34

## [0.2.88](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.87...language-server-runtimes/v0.2.88) (2025-05-27)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.32 to ^0.1.33

## [0.2.87](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.86...language-server-runtimes/v0.2.87) (2025-05-23)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.31 to ^0.1.32

## [0.2.86](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.85...language-server-runtimes/v0.2.86) (2025-05-22)


### Bug Fixes

* remove the supports workspace check for didChangeWorkspaceFolder event ([#522](https://github.com/aws/language-server-runtimes/issues/522)) ([f5977cc](https://github.com/aws/language-server-runtimes/commit/f5977cc52bfd5048da48ed0e67e3bebcd302f7b4))

## [0.2.85](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.84...language-server-runtimes/v0.2.85) (2025-05-22)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.30 to ^0.1.31

## [0.2.84](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.83...language-server-runtimes/v0.2.84) (2025-05-21)


### Bug Fixes

* make test independent of sdk version ([#519](https://github.com/aws/language-server-runtimes/issues/519)) ([112feba](https://github.com/aws/language-server-runtimes/commit/112feba70219a98a12f13727d67c540205fa9c9f))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.29 to ^0.1.30

## [0.2.83](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.82...language-server-runtimes/v0.2.83) (2025-05-19)


### Features

* add routing to didCreateFiles, didDeleteFiles, didRenameFiles & didSaveTextDocument ([#512](https://github.com/aws/language-server-runtimes/issues/512)) ([c4c2bc4](https://github.com/aws/language-server-runtimes/commit/c4c2bc48af9f7c432af97d318bc5f580ccf76067))


### Bug Fixes

* **runtimes:** add PII filtering for process crash error reporting ([4ee967d](https://github.com/aws/language-server-runtimes/commit/4ee967db29d26a5aa12e0d5263fb69c2773209d5))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.28 to ^0.1.29

## [0.2.82](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.81...language-server-runtimes/v0.2.82) (2025-05-15)


### Features

* emit telemetry event to lsp client on standalone process crash ([432a68a](https://github.com/aws/language-server-runtimes/commit/432a68a3f46768dfbdc8e5233ff4b825cbaa1b92))
* support using rootUri for workspaceFolders and handle workspaceChangeEvent ([#509](https://github.com/aws/language-server-runtimes/issues/509)) ([fa9892e](https://github.com/aws/language-server-runtimes/commit/fa9892ed7d4d4ff09f0801fdbff07bc1d725ef85))


### Bug Fixes

* update shape of process crash telemetry event ([0ccd083](https://github.com/aws/language-server-runtimes/commit/0ccd0837775101668aa6d32e31b6b33cbd010c11))

## [0.2.81](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.80...language-server-runtimes/v0.2.81) (2025-05-14)


### Features

* adding new params for mcp servers buttons ([#502](https://github.com/aws/language-server-runtimes/issues/502)) ([73fd208](https://github.com/aws/language-server-runtimes/commit/73fd20806f94d7134f6a24f39353c6b53f991e91))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.27 to ^0.1.28

## [0.2.80](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.79...language-server-runtimes/v0.2.80) (2025-05-13)


### Features

* support remove tool in Agent ([#501](https://github.com/aws/language-server-runtimes/issues/501)) ([443415e](https://github.com/aws/language-server-runtimes/commit/443415ee15349913eb2e8876cb56bb26c02a9e31))


### Bug Fixes

* filter expired certificates in tets ([#506](https://github.com/aws/language-server-runtimes/issues/506)) ([2dbb80f](https://github.com/aws/language-server-runtimes/commit/2dbb80f15f9c770f104d1af9910bd71fa591b38b))

## [0.2.79](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.78...language-server-runtimes/v0.2.79) (2025-05-12)


### Features

* add displayLocation property and inlineEditSupport capability for tab-tab-tab workflow ([#492](https://github.com/aws/language-server-runtimes/issues/492)) ([b7c4718](https://github.com/aws/language-server-runtimes/commit/b7c4718b9bd84e08e72b992da5d699549af9f115))
* add workspaceIdentifier to AWSInitializationOptions ([#497](https://github.com/aws/language-server-runtimes/issues/497)) ([256c549](https://github.com/aws/language-server-runtimes/commit/256c549df6d446886457dd83ea4b71f31d3bf063))
* notifications to client about file system operations ([#500](https://github.com/aws/language-server-runtimes/issues/500)) ([a7efcf8](https://github.com/aws/language-server-runtimes/commit/a7efcf8052ec382d3c4cd706059873b0b44fb314))


### Bug Fixes

* avoid path import ([5ee633a](https://github.com/aws/language-server-runtimes/commit/5ee633aedcdb5244e9b7b2aa92534ebe07aee761))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.26 to ^0.1.27

## [0.2.78](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.77...language-server-runtimes/v0.2.78) (2025-05-02)


### Features

* change getConfigurationFromServer to fetch from all servers and aggregate ([#489](https://github.com/aws/language-server-runtimes/issues/489)) ([5c13d69](https://github.com/aws/language-server-runtimes/commit/5c13d6968683422468982ea1a1d7ac21d1649ae2))
* delete cognito, update optel sdk, use otlp exporters ([#437](https://github.com/aws/language-server-runtimes/issues/437)) ([446b1b8](https://github.com/aws/language-server-runtimes/commit/446b1b8d47248ac4b64b7711e44b32c7c5e8cd10))

## [0.2.77](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.76...language-server-runtimes/v0.2.77) (2025-04-25)


### Features

* **runtimes:** extend TestFeatures with API for simulating LSP init flow ([#483](https://github.com/aws/language-server-runtimes/issues/483)) ([fa41c3d](https://github.com/aws/language-server-runtimes/commit/fa41c3d662cdf5f9cd5c2312f7f11abbda50045f))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.25 to ^0.1.26

## [0.2.76](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.75...language-server-runtimes/v0.2.76) (2025-04-24)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.24 to ^0.1.25

## [0.2.75](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.74...language-server-runtimes/v0.2.75) (2025-04-23)


### Features

* allow write stream for tool invocations ([07e7c53](https://github.com/aws/language-server-runtimes/commit/07e7c534d715836c99c08451e07805d8bf5cd668))

## [0.2.74](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.73...language-server-runtimes/v0.2.74) (2025-04-22)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.23 to ^0.1.24

## [0.2.73](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.72...language-server-runtimes/v0.2.73) (2025-04-22)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.22 to ^0.1.23

## [0.2.72](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.71...language-server-runtimes/v0.2.72) (2025-04-22)


### Features

* add cancellation token to agent spec ([#472](https://github.com/aws/language-server-runtimes/issues/472)) ([1e65017](https://github.com/aws/language-server-runtimes/commit/1e650179dc22692ffe2c5399a45731dc520506a4))

## [0.2.71](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.70...language-server-runtimes/v0.2.71) (2025-04-22)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.21 to ^0.1.22

## [0.2.70](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.69...language-server-runtimes/v0.2.70) (2025-04-22)


### Bug Fixes

* route correct request type to button click ([#467](https://github.com/aws/language-server-runtimes/issues/467)) ([d481123](https://github.com/aws/language-server-runtimes/commit/d4811237789514df1420f0842819f9a4de83dc5f))

## [0.2.69](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.68...language-server-runtimes/v0.2.69) (2025-04-21)


### Features

* add buttonClick event to chat ([#464](https://github.com/aws/language-server-runtimes/issues/464)) ([32b3bb9](https://github.com/aws/language-server-runtimes/commit/32b3bb9cca7bf09d412e87cc9e062ac99d847bd2))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.20 to ^0.1.21

## [0.2.68](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.67...language-server-runtimes/v0.2.68) (2025-04-21)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.19 to ^0.1.20

## [0.2.67](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.66...language-server-runtimes/v0.2.67) (2025-04-20)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.18 to ^0.1.19

## [0.2.66](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.65...language-server-runtimes/v0.2.66) (2025-04-20)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.17 to ^0.1.18

## [0.2.65](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.64...language-server-runtimes/v0.2.65) (2025-04-20)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.16 to ^0.1.17

## [0.2.64](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.63...language-server-runtimes/v0.2.64) (2025-04-20)


### Features

* **types:** add prompt input option change ([#449](https://github.com/aws/language-server-runtimes/issues/449)) ([dea0fb9](https://github.com/aws/language-server-runtimes/commit/dea0fb99acb3fc3b2231a239b98593bfbbb9292e))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.15 to ^0.1.16

## [0.2.63](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.62...language-server-runtimes/v0.2.63) (2025-04-16)


### Features

* add LSP extension for sending telemetry for inline chat result action ([#408](https://github.com/aws/language-server-runtimes/issues/408)) ([26c7a0f](https://github.com/aws/language-server-runtimes/commit/26c7a0f43aaf535fcec6d081fd9bee0ecfd2c13f))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.14 to ^0.1.15

## [0.2.62](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.61...language-server-runtimes/v0.2.62) (2025-04-16)


### Features

* show dev profile protocol changes ([#432](https://github.com/aws/language-server-runtimes/issues/432)) ([730460c](https://github.com/aws/language-server-runtimes/commit/730460cdcc77341c2731b9064ab1eb6297ec4a64))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.13 to ^0.1.14

## [0.2.61](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.60...language-server-runtimes/v0.2.61) (2025-04-16)


### Bug Fixes

* revert the version of jose to 5.9.6 ([#441](https://github.com/aws/language-server-runtimes/issues/441)) ([6ebc326](https://github.com/aws/language-server-runtimes/commit/6ebc326eaf577159ba1bbaace37c24b6a0633226))

## [0.2.60](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.59...language-server-runtimes/v0.2.60) (2025-04-15)


### Bug Fixes

* correct global context configuration param type ([#439](https://github.com/aws/language-server-runtimes/issues/439)) ([95c40fc](https://github.com/aws/language-server-runtimes/commit/95c40fca6212cc7d0f0e7c33d44fb0d8322f22f7))

## [0.2.59](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.58...language-server-runtimes/v0.2.59) (2025-04-15)


### Features

* add initialization configuration options for file indexing ([#436](https://github.com/aws/language-server-runtimes/issues/436)) ([155546f](https://github.com/aws/language-server-runtimes/commit/155546fe092bad040817abd21816ec5051b897f3))

## [0.2.58](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.57...language-server-runtimes/v0.2.58) (2025-04-14)


### Features

* collect telemetry data from standalone runtime ([#392](https://github.com/aws/language-server-runtimes/issues/392)) ([76d6869](https://github.com/aws/language-server-runtimes/commit/76d68699fdb49147427b22574d7d1794c0bc31e6))


### Bug Fixes

* agent tools are shared between servers ([01a9f08](https://github.com/aws/language-server-runtimes/commit/01a9f08f5c1f5920f519461fae8a7b8d92578233))

## [0.2.57](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.56...language-server-runtimes/v0.2.57) (2025-04-14)


### Features

* inject home directory into runtimes.  ([#424](https://github.com/aws/language-server-runtimes/issues/424)) ([595475e](https://github.com/aws/language-server-runtimes/commit/595475e448e9dc8fb74c4aec9c31eb7852db6e45))
* protocol extensions for chat tab actions and export features ([#433](https://github.com/aws/language-server-runtimes/issues/433)) ([10019fe](https://github.com/aws/language-server-runtimes/commit/10019fe875658ac46bf26b995d01416a852e2432))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.12 to ^0.1.13

## [0.2.56](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.55...language-server-runtimes/v0.2.56) (2025-04-10)


### Features

* expose predicate to check symbolic link ([02002af](https://github.com/aws/language-server-runtimes/commit/02002af823cce5feeefb00e243d8b48beab576e6))
* **types:** add mode to fs writeFile ([#423](https://github.com/aws/language-server-runtimes/issues/423)) ([daae4e8](https://github.com/aws/language-server-runtimes/commit/daae4e8e665bd334e6109921d9efcd5ab12c4ff8))


### Bug Fixes

* avoid deprecated attribute path ([8efb2de](https://github.com/aws/language-server-runtimes/commit/8efb2deff9aeb670f211920d892f0ba3c17bab0e))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.11 to ^0.1.12

## [0.2.55](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.54...language-server-runtimes/v0.2.55) (2025-04-07)


### Features

* added chat history protocol ([#410](https://github.com/aws/language-server-runtimes/issues/410)) ([a4fcef6](https://github.com/aws/language-server-runtimes/commit/a4fcef6459f4224a6bf16d3ce6e88ef326fec3aa))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.10 to ^0.1.11

## [0.2.54](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.53...language-server-runtimes/v0.2.54) (2025-04-07)


### Bug Fixes

* support JSON Schema extension keywords and properly infer required fields ([995a306](https://github.com/aws/language-server-runtimes/commit/995a3066a445b7466a22faeba0b4f7d35d0fb9a0))

## [0.2.53](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.52...language-server-runtimes/v0.2.53) (2025-04-02)


### Features

* context support in protocol ([#404](https://github.com/aws/language-server-runtimes/issues/404)) ([70b8507](https://github.com/aws/language-server-runtimes/commit/70b8507f1c95a79d74c49e7153e772d11372dc65))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.9 to ^0.1.10

## [0.2.52](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.51...language-server-runtimes/v0.2.52) (2025-04-02)


### Bug Fixes

* add requestId to InlineChat response ([#403](https://github.com/aws/language-server-runtimes/issues/403)) ([3bee702](https://github.com/aws/language-server-runtimes/commit/3bee70222b6d9bd3e5bde3b046593be2e80b8d4c))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.8 to ^0.1.9

## [0.2.51](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.50...language-server-runtimes/v0.2.51) (2025-04-01)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.7 to ^0.1.8

## [0.2.50](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.49...language-server-runtimes/v0.2.50) (2025-04-01)


### Features

* add extension for inline chat ([#391](https://github.com/aws/language-server-runtimes/issues/391)) ([52abd83](https://github.com/aws/language-server-runtimes/commit/52abd839b396c92863bca18c9bb33a7875192c3d))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.6 to ^0.1.7

## [0.2.49](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.48...language-server-runtimes/v0.2.49) (2025-03-31)


### Features

* add agent interface for tool creation and usage ([c420d68](https://github.com/aws/language-server-runtimes/commit/c420d68c563260ea933907ceeefac117f5462ac9))

## [0.2.48](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.47...language-server-runtimes/v0.2.48) (2025-03-25)


### Bug Fixes

* put extended proxy behind feature flag ([#385](https://github.com/aws/language-server-runtimes/issues/385)) ([41b01bd](https://github.com/aws/language-server-runtimes/commit/41b01bd0131afc76c2dd52f5d3b763751352ca3e))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.5 to ^0.1.6

## [0.2.47](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.46...language-server-runtimes/v0.2.47) (2025-03-20)


### Features

* extended protocol for conversation-based agents experience support ([#368](https://github.com/aws/language-server-runtimes/issues/368)) ([0bc496e](https://github.com/aws/language-server-runtimes/commit/0bc496ea8d9411b68efe7901168f5f8257a61a8e))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.4 to ^0.1.5

## [0.2.46](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.45...language-server-runtimes/v0.2.46) (2025-03-20)


### Features

* empty line PR to release https://github.com/aws/language-server-runtimes/pull/379 ([#382](https://github.com/aws/language-server-runtimes/issues/382)) ([2663a5e](https://github.com/aws/language-server-runtimes/commit/2663a5e748e1b63e5b422968af562fd39f9a0da2))

## [0.2.45](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.44...language-server-runtimes/v0.2.45) (2025-03-18)


### Features

* **runtimes:** cache and expose initializeParams as a feature ([#378](https://github.com/aws/language-server-runtimes/issues/378)) ([e3d4e17](https://github.com/aws/language-server-runtimes/commit/e3d4e1772d29955ae71a6761f1be3251c443215e))

## [0.2.44](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.43...language-server-runtimes/v0.2.44) (2025-03-17)


### Features

* **types:** add next token to inline completion interface ([d42a832](https://github.com/aws/language-server-runtimes/commit/d42a832a70d0ee23d4cde18c8771bf46b2f18048))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.3 to ^0.1.4

## [0.2.43](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.42...language-server-runtimes/v0.2.43) (2025-03-17)


### Features

* **runtimes:** extend awsClientCapabilities generically to signal server-specific capabilities ([9fd0f00](https://github.com/aws/language-server-runtimes/commit/9fd0f00a784521c9ae4dac360d2eb8c81ab299fa))


### Bug Fixes

* **runtimes:** add doUpdateConfiguration to TestFeatures ([21d5d1d](https://github.com/aws/language-server-runtimes/commit/21d5d1dc7c73499475b7c88c98d2ce760e5d26c8))

## [0.2.42](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.41...language-server-runtimes/v0.2.42) (2025-03-12)


### Bug Fixes

* **runtimes:** maintain nodejs built-in certificates for SDK proxy configuration ([#362](https://github.com/aws/language-server-runtimes/issues/362)) ([83fa698](https://github.com/aws/language-server-runtimes/commit/83fa698b3d0446f1b3cb6f1237866910a966026f))

## [0.2.41](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.40...language-server-runtimes/v0.2.41) (2025-03-11)


### Features

* **types:** types for device code support ([#353](https://github.com/aws/language-server-runtimes/issues/353)) ([aa2fd53](https://github.com/aws/language-server-runtimes/commit/aa2fd53ab14bbe412ede696e7eb86cd19a9b9b0b))


### Bug Fixes

* fix the flaky test timeout error ([#359](https://github.com/aws/language-server-runtimes/issues/359)) ([b907843](https://github.com/aws/language-server-runtimes/commit/b9078435c918077215ff127ca8e84425bda9c4c0))

## [0.2.40](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.39...language-server-runtimes/v0.2.40) (2025-03-10)


### Features

* **runtimes:** emit telemetry from SDK proxy configuration utility ([a82a708](https://github.com/aws/language-server-runtimes/commit/a82a70810592909e1d82c74406124de847f1af0b))
* update protocol for regions use cases ([#355](https://github.com/aws/language-server-runtimes/issues/355)) ([50ef5c7](https://github.com/aws/language-server-runtimes/commit/50ef5c78e5d3e0c67c47b32ed147b7e21fee8116))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.2 to ^0.1.3

## [0.2.39](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.38...language-server-runtimes/v0.2.39) (2025-03-06)


### Features

* **runtimes:** add UpdateConfiguration protocol and server handlers ([df24447](https://github.com/aws/language-server-runtimes/commit/df244475bf08caafd6fb4c905de8fbbce970af1d))


### Bug Fixes

* **runtimes:** catch unhandled encryption validation and process exeptions ([e950103](https://github.com/aws/language-server-runtimes/commit/e9501038192fbc6acfa144f48c33faeef61d69d8))

## [0.2.38](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.37...language-server-runtimes/v0.2.38) (2025-02-27)


### Features

* add new lsp extension to send dependency information from client to servers ([#338](https://github.com/aws/language-server-runtimes/issues/338)) ([cbaf65f](https://github.com/aws/language-server-runtimes/commit/cbaf65fa67df3173ded718b7c93b29054129d3c7))
* get telemetry aws config from env variables ([#345](https://github.com/aws/language-server-runtimes/issues/345)) ([e2d7267](https://github.com/aws/language-server-runtimes/commit/e2d7267aff2a5c3d3fe92131b9478319a9a91c6e))
* **runtimes:** extended network proxy support ([7369086](https://github.com/aws/language-server-runtimes/commit/7369086ad519843f0dfc74f7124e23f129f21e63))


### Bug Fixes

* add missing telemetry files ([#344](https://github.com/aws/language-server-runtimes/issues/344)) ([e592796](https://github.com/aws/language-server-runtimes/commit/e592796f901000e58fbdf93860a50ea697adaa89))
* export operational telemetry schemas ([#340](https://github.com/aws/language-server-runtimes/issues/340)) ([5b4ca25](https://github.com/aws/language-server-runtimes/commit/5b4ca25a03a3cfe5671bb01eae8e1d3c92c3b979))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.1 to ^0.1.2

## [0.2.37](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.36...language-server-runtimes/v0.2.37) (2025-02-24)


### Features

* add opt-out mechanism to operational telemetry ([#330](https://github.com/aws/language-server-runtimes/issues/330)) ([0de11b1](https://github.com/aws/language-server-runtimes/commit/0de11b10b5556848633df351defe84350c7b5da1))


### Bug Fixes

* moving the telemetry logging for initialization options to the l… ([#337](https://github.com/aws/language-server-runtimes/issues/337)) ([3f0a826](https://github.com/aws/language-server-runtimes/commit/3f0a8262ea8e809341ffce4f503517339267917b))

## [0.2.36](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.35...language-server-runtimes/v0.2.36) (2025-02-18)


### Features

* add operational telemetry interface ([#312](https://github.com/aws/language-server-runtimes/issues/312)) ([44ae86c](https://github.com/aws/language-server-runtimes/commit/44ae86c1f33b2a71702cc55b2ad78c2ec22e380f))

## [0.2.35](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.34...language-server-runtimes/v0.2.35) (2025-02-12)


### Features

* **runtimes:** extract reusable runtime logic into the `base-runtime.ts` ([ebcb52f](https://github.com/aws/language-server-runtimes/commit/ebcb52f66dca8c85d3a842b21c8dbaccb19d6ad0))


### Bug Fixes

* adding try/catch to initialize lsp server, added telemetry log events  ([#320](https://github.com/aws/language-server-runtimes/issues/320)) ([48b064b](https://github.com/aws/language-server-runtimes/commit/48b064b5b690e5ce49efff2066f60b58b6f283d2))

## [0.2.34](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.33...language-server-runtimes/v0.2.34) (2025-02-04)


### Features

* implement sdk runtime configurator to configure sdk clients at runtime ([#316](https://github.com/aws/language-server-runtimes/issues/316)) ([ef82756](https://github.com/aws/language-server-runtimes/commit/ef827565b32d1482b6e08d66b78774d7aed544eb))

## [0.2.33](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.32...language-server-runtimes/v0.2.33) (2025-01-28)


### Features

* add save option to initializeResult to allow LSP server to listen to save file events ([#309](https://github.com/aws/language-server-runtimes/issues/309)) ([d80688f](https://github.com/aws/language-server-runtimes/commit/d80688fe272cedd352a9e5ed8cd13279cad392a7))


### Bug Fixes

* explicit check for initializationOptions and add optional chaining ([#310](https://github.com/aws/language-server-runtimes/issues/310)) ([e97456d](https://github.com/aws/language-server-runtimes/commit/e97456d6d5352042364f860483ea2721fc3268e1))

## [0.2.32](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.31...language-server-runtimes/v0.2.32) (2025-01-27)


### Features

* **runtimes:** extend lsp with didSaveTextDocument and lsp.worksapce with didCreateFiles, didDeleteFiles and didRenameFiles ([e8df283](https://github.com/aws/language-server-runtimes/commit/e8df28359cdca9efdaf05dd963ef52d7fc45531b))


### Bug Fixes

* handling of aws object of initializationOptions and initialize error handling ([#306](https://github.com/aws/language-server-runtimes/issues/306)) ([f71547a](https://github.com/aws/language-server-runtimes/commit/f71547a7a27adb62231e2c096560988a09ff6fea))
* throw error on initialize fail ([#307](https://github.com/aws/language-server-runtimes/issues/307)) ([df148a2](https://github.com/aws/language-server-runtimes/commit/df148a27bf4d84ec3466920848eff3e70bef493a))

## [0.2.31](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.30...language-server-runtimes/v0.2.31) (2025-01-16)


### Features

* adding support for readFileSync method in workspace.fs ([#299](https://github.com/aws/language-server-runtimes/issues/299)) ([3ef292a](https://github.com/aws/language-server-runtimes/commit/3ef292a483d0f41e804511e1d951e09f5da36d46))

## [0.2.30](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.29...language-server-runtimes/v0.2.30) (2025-01-07)


### Features

* add env variables getter in runtime ([#295](https://github.com/aws/language-server-runtimes/issues/295)) ([93be997](https://github.com/aws/language-server-runtimes/commit/93be9970f8c6aa23f609220e0c132e37fe567210))

## [0.2.29](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.28...language-server-runtimes/v0.2.29) (2025-01-03)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.1.0 to ^0.1.1

## [0.2.28](https://github.com/aws/language-server-runtimes/compare/language-server-runtimes/v0.2.27...language-server-runtimes/v0.2.28) (2025-01-02)


### Features

* **runtimes:** log detail server info during initialization ([#285](https://github.com/aws/language-server-runtimes/issues/285)) ([cd4ac14](https://github.com/aws/language-server-runtimes/commit/cd4ac14381599c8599c70a6df85ac62cc9668832))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @aws/language-server-runtimes-types bumped from ^0.0.7 to ^0.1.0

## [0.2.27] - 2024-11-15

### Changed
- Identity Management: Put SSO token inside the 'data' field for encrypted credentials as required by Auth

### Removed
- Identity Management: Removed implicit sso:account:access scope in aws-lsp-identity. Removing unnecessary option from UpdateProfile

## [0.2.26] - 2024-11-13

### Added
- Add GetSsoTokenResult.updateCredentialsParams to avoid decrypt/recrypt in destinations

## [0.2.25] - 2024-11-13

### Added
- Extended protocol with showNotification client capability
- Notification interface supports dynamic registration

## [0.2.24] - 2024-10-30

### Changed

- Updated `workspace.fs` methods: `remove` renamed to `rm`, `copy` renamed to `copyFile` and added `options` parameters. (#247)

## [0.2.23] - 2024-10-24

### Added

- Add `platform` value to `Runtime` feature injected in every Server (#244)

## [0.2.22] - 2024-10-24

### Added

- Add encryption to the accessToken in Identity Management protocol

### Changed

- Minor updates to `GetSsoToken` request parameters

### Removed

- Remove unused `onUpdateSsoTokenManagement` in Identity Management protocol

## [0.2.21] - 2024-10-23

### Added

- Add `workspace/applyEdit` functionality to the LSP interface
- Add `writeFile`, `appendFile` and `mkdir` functionality to `workspace.fs`
- Create `Notification` interface for servers

### Changed

- Update `@aws/language-server-runtimes-types` dependency from 0.0.6 to 0.0.7

## [0.2.20] - 2024-10-11

### Changed

- Relax error codes in Identity Management protocol (#223).
- Minor changes in Identity Management protocol (#222).

## [0.2.19] - 2024-10-09

- Update Identity Management protocol definition
- Export Identity Management interfaces in `server-interface`

## [0.2.18] - 2024-09-25

- Extend LSP interface with `getAvailableServerConfigurations` that allows clients to request available server configuration values
- Extend `InitializeResult.awsServerCapabilities` with  `configurationProvider` field that allows servers to inform clients about available configuration fields
- Add `getAllTextDocuments` method to Workspace
- Add routing for `didChangeConfiguration` and `initialized` notifications to ensure all servers in a bundle get these notifications instead of the last server that registered a handler

## [0.2.17] - 2024-09-17

- Fix CVE-2024-45296: update `path-to-regexp` dependency

## [0.2.16] - 2024-09-13

- Extend the protocol and server interface with Identity Management feature 

## [0.2.15] - 2024-09-06

- Honor shared aws config file in the standalone runtime

## [0.2.14] - 2024-08-30

- Extend LSP InitializeParams with custom `initializationInfo.aws` object to accept more custom data from client
- Add new `Runtime` Feature, passed from runtime to Server impementation during initialization

## [0.2.13] - 2024-08-16

- Add support for window/showDocument, window/showMessage and window/showMessageRequest LSP handler

## [0.2.12] - 2024-07-19

- Add onSignatureHelp request handler
- Fix chat runtime to allow "0" to be used as a partial token in chat request 

## [0.2.11] - 2024-07-15

- Fixed InitializeResult merge logic to account for arrays in the initiliaze handlers

## [0.2.10] - 2024-07-01

- Added support for `textDocument/semanticTokens/full` [LSP feature](https://microsoft.github.io/language-server-protocol/specifications/lsp/3.17/specification/#semanticTokens_fullRequest)

## [0.2.9] - 2024-07-01

- Make sure errors are returned correctly in encrypted chat

## [0.2.8] - 2024-06-26

- Update error handling in encrypted chat 

## [0.2.7] - 2024-06-20

- Introduce encrypted chat class into the standalone runtime that decrypts incoming chat requests and decrypts outgoing chat responses on the runtime level

## [0.2.6] - 2024-06-05

- Extend server handshake to register chat quick actions

## [0.2.5] - 2024-05-17

- Extend telemetry endpoint in the protocol and add handler in Telemetry feature  

## [0.2.4] - 2024-05-10

- Remove `onCopyCodeToClipboard` and `onVote` events from chat interface

## [0.2.3] - 2024-04-24

- Added support for `didChangeWorkspaceFolders` notification to LSP feature
- Migrated away type definitons to new `@aws/language-server-runtimes-types` package
- Remove hardcoded `hoverProvider` from runtimes during connection handshake

## [0.2.2] - 2024-04-16

- Fixed Auth feature: allowed params by-name and by-position

## [0.2.1] - 2024-04-03

- Add routing to `LSP.executeCommand` server runtimes implementation: not runtimes will route LSP commands for execution to server between multiple registered servers

## [0.2.0] - 2024-03-26

- Refactored repository directories structure to better match project architecture
- Added new Chat feature to model and implement Chat-based GenAI assistant server feature
- Added support for `onDidFormatDocument` and `onDidOpenTextDocument` requests to LSP feature

## [0.1.1] - 2023-11-21

- Initial release containing `standalone` and `webworker` runtimes
