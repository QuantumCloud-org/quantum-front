/**
 * Cross-language vectors for wire protocol v1, copied from
 * quantum-backend/quantum-common/quantum-common-security/src/test/java/com/alpha/security/crypto/E2eVectorTest.java.
 * Both sides must stay in sync: change them together.
 *
 * The private scalars are public test values, not keys of any environment;
 * the signing vector only ships its public key and signature.
 */
export const CLIENT_PRIV =
  '1111111111111111111111111111111111111111111111111111111111111111'
export const SALT =
  '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f'
export const KID = 'AAECAwQFBgcICQoLDA0ODw'
export const NONCE_HEX = 'a0a1a2a3a4a5a6a7a8a9aaabacadaeaf'
export const TS = '1764547200000'
export const REQ_IV = '000102030405060708090a0b'
export const REQ_PLAINTEXT = '{"username":"alice","nick":"张三"}'
export const REQ_METHOD = 'POST'
export const REQ_PATH = '/system/user?deptId=1'
export const GET_METHOD = 'GET'
export const GET_PATH = '/system/user/list?pageNum=1&pageSize=10'
export const RESP_IV = '0c0d0e0f1011121314151617'
export const RESP_PLAINTEXT = '{"code":200,"message":"操作成功"}'

export const CLIENT_PUB =
  '040217e617f0b6443928278f96999e69a23a4f2c152bdf6d6cdf66e5b80282d4ed' +
  '194a7debcb97712d2dda3ca85aa8765a56f45fc758599652f2897c65306e5794'
export const SERVER_PUB =
  '04d65a93977caa3d1b081852ff57a79e465f1660577304baead505dd3a48589cf3' +
  '50185e895372df6221ea3a137557e473fddb6755f05bd507c3c533fce9c91285'
export const KEY =
  'fabfae1bde6775805535428db96c8e566b5839fcf15ff46a28ac623775165050'
export const REQ_CT =
  'd8fd5a6602d599c3a6179c9e41022e040ccf8ba7a6621aa07cb3aebef454af19' +
  '3b27c206ad8d1dcf0d8fd7775363d124050f0c34'
export const GET_CT = 'cf4f0292cc4b2d7ed1534782134cdd23'
export const RESP_CT =
  '9981baaeb916098dcf2fb0dc26b7af80462f291e0e21e2013ffe54a895b6949c' +
  '7d998cf066ea3ea07b04685df8b44d11fbc227c733'

/** One-off P-256 signing public key (SPKI base64) and its P1363 signature over the handshake transcript. */
export const SIGNING_SPKI =
  'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE1zbt3aA2La9oXRarN9CrcVHGraCxWh0/' +
  'vhu5DItdt/R3u1j6rlxII/tdo2oMblj0/GlgztkDggIaMRGtFmjgyQ=='
export const SIG =
  'NOf2g1l6nW/WcJNoVUUUGr5p37jiW+NXQjycgpQZUkC26OD7Af72scVImvQ8rh20Escw/pS9s97+IgHlNC8lSA=='
