/**
 * 24 titik lapangan (x, y) yang ditulis game (0x1598910) saat pemain ditaruh di suatu posisi. Satu huruf basis 36 per angka.
 * Cocok 1.419 dari 1.419 slot taktik pada save contoh (log 120).
 */
export const POSITION_GRID: Record<string, string> = {
  GK: 'd0c1c2c3d0d1d2d3d0e1e2e3d0c2c4c6d0d2d4d6d0e2e4e6',
  DL: '8227292d9277797da2c7c9cd552a2i2l653a3i3l959a9i9l',
  DCL: 'a267696db2b7b9bdc2g7g9gda4595h5hb4a9ahahc4f9fhfh',
  DC: 'c287898dd2d7d9dde2i7i9idc4898h8hd4d9dhdhe4i9ihih',
  DCR: 'e2a7a9adf2f7f9fdg2k7k9kde4b9bhbhf4g9ghghg4l9lhlh',
  DR: 'g2e7e9edh2j7j9jdi2o7o9odh5hahihlk5naninll5oaoiol',
  DML: '44292d2i94797d7ie4c9cdci282c2l2n383c3l3n989c9l9n',
  DMCL: '64696d6ib4b9bdbig4g9gdgi575b5k5ma7abakamf7fbfkfm',
  DMC: '84898d8id4d9dddii4i9idii878b8k8md7dbdkdmi7ibikim',
  DMCR: 'a4a9adaif4f9fdfik4k9kdkib7bbbkbmg7gbgkgml7lblklm',
  DMR: 'c4e9edeih4j9jdjim4o9odoih8hchlhnn8ncnlnno8ocolon',
  ML: '462b2g2m967b7g7me6cbcgcm2a2f2o2r3a3f3o3r9a9f9o9r',
  MCL: '666b6g6mb6bbbgbmg6gbgggm595e5n5qa9aeanaqf9fefnfq',
  MC: '868b8g8md6dbdgdmi6ibigim898e8n8qd9dedndqi9ieiniq',
  MCR: 'a6abagamf6fbfgfmk6kbkgkmb9bebnbqg9gegngql9lelnlq',
  MR: 'c6ebegemh6jbjgjmm6obogomhahfhohrnanfnonroaofooor',
  AML: '492d2j2q997d7j7qe9cdcjcq2d2k2s2v3d3k3s3v9d9k9s9v',
  AMCL: '696d6j6qb9bdbjbqg9gdgjgq5c5j5r5uacajaraufcfjfrfu',
  AMC: '898d8j8qd9dddjdqi9idijiq8c8j8r8udcdjdrduicijiriu',
  AMCR: 'a9adajaqf9fdfjfqk9kdkjkqbcbjbrbugcgjgrgulcljlrlu',
  AMR: 'c9edejeqh9jdjjjqm9odojoqhdhkhshvndnknsnvodokosov',
  STL: '2d2f2n2v7d7f7n7vcdcfcncv2g2p2w2z2g2p3w6z9g9p9wbz',
  STCL: '6d6f6n6vbdbfbnbvgdgfgngv3f3o5vay8f8oavbydfdofvcy',
  STC: '8d8f8n8vdddfdndvidifiniv8f8o8vcydfdodvdyifioivey',
  STCR: 'adafanavfdfffnfvkdkfknkvdfdobveyifiogvfynfnolvgy',
  STR: 'edefenevjdjfjnjvodofonovhghphwfzogopnwkzogopowoz',
};
