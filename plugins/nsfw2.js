// plugins/nsfw2.js
// 🔞 ARSLAN MDX — NSFW2 Plugin (static URL pools, no API dependency)
// deps: npm install axios
// Commands: .nsfw2  .konachan  .animehot

import axios from 'axios';
import logger from '../utils/logger.js';

const cooldowns = new Map();
const COOLDOWN_MS = 3_000;

function isOnCooldown(jid) {
  const last = cooldowns.get(jid) ?? 0;
  if (Date.now() - last < COOLDOWN_MS) return true;
  cooldowns.set(jid, Date.now());
  return false;
}

// ── Pool 1: konachan direct images ───────────────────────
const KONACHAN_POOL = [
  'https://konachan.com/sample/79580dfece36d208c76d55fe22ca21ec/Konachan.com%20-%20316451%20sample.jpg',
  'https://konachan.com/sample/737a707688c52fdfdd74797e76d67ee2/Konachan.com%20-%20316192%20sample.jpg',
  'https://konachan.com/sample/d274dae687e5755fa73dfe709de90b47/Konachan.com%20-%20316017%20sample.jpg',
  'https://konachan.com/sample/e94bc73cafb5d81656f0f54051a3676f/Konachan.com%20-%20313642%20sample.jpg',
  'https://konachan.com/sample/b3c757c85db4a1fd6715d87539d17cd4/Konachan.com%20-%20317400%20sample.jpg',
  'https://konachan.com/sample/c7d25d49db9857a6dbb8a45c0ab76dad/Konachan.com%20-%20317300%20sample.jpg',
  'https://konachan.com/sample/8f46ff65ee4b208316a0c4bdcc989370/Konachan.com%20-%20317317%20sample.jpg',
  'https://konachan.com/sample/2009598d749a5a111e61d5c65e3c757c/Konachan.com%20-%20317279%20sample.jpg',
  'https://konachan.com/sample/74f1ce532d4c347be6adaba1a57ac3ca/Konachan.com%20-%20317199%20sample.jpg',
  'https://konachan.com/sample/a43380a7d8d1e68d3fa3fcfb920119e6/Konachan.com%20-%20314913%20sample.jpg',
  'https://konachan.com/sample/8960664dbe1cb632e8a536be6124082e/Konachan.com%20-%20314170%20sample.jpg',
  'https://konachan.com/sample/7945931e487e718eddf4a3ac01b34426/Konachan.com%20-%20315274%20sample.jpg',
  'https://konachan.com/image/1bd456b822451d2d252c957466b3f3eb/Konachan.com%20-%20313319%20ass%20brown_hair%20edogawa_roman%20fellatio%20long_hair%20male%20original%20panties%20short_hair%20underwear.jpg',
  'https://konachan.com/sample/61b3fae697a0d0dd6b044114946875b3/Konachan.com%20-%20313145%20sample.jpg',
  'https://konachan.com/jpeg/5f228c2ea3a3d24b53816b1356503bfc/Konachan.com%20-%20313112%20blue_eyes%20daruzenon%20fellatio%20original%20penis%20uncensored.jpg',
  'https://konachan.com/sample/2ae3f719c828d198d9eed04150a76f94/Konachan.com%20-%20311198%20sample.jpg',
  'https://konachan.com/sample/8ab665e14e643263cbc71b8e5d0f97bd/Konachan.com%20-%20311137%20sample.jpg',
  'https://konachan.com/sample/1a673910ee1120f32777f279be8683e4/Konachan.com%20-%20310110%20sample.jpg',
  'https://konachan.com/sample/2b1a6987a70ae6e293c4ed3bbc7631b7/Konachan.com%20-%20306841%20sample.jpg',
  'https://konachan.com/sample/4c927111f51f3ea4da389d0e370cedae/Konachan.com%20-%20304452%20sample.jpg',
  'https://konachan.com/sample/39efd4561b8b3816e41597aa65cb57ee/Konachan.com%20-%20304449%20sample.jpg',
  'https://konachan.com/image/c9cae6f76871cbd7e92e83b188c31b9d/Konachan.com%20-%20307462%20atelier%20atelier_ryza%20blush%20breasts%20brown_hair%20cleavage%20close%20cropped%20fellatio%20gloves%20hat%20necklace%20penis%20reisalin_stout%20ricegnat%20short_hair%20uncensored.jpg',
  'https://konachan.com/sample/bc2cb7a28e1fb1afc3fb8ff8238ed167/Konachan.com%20-%20304447%20sample.jpg',
  'https://konachan.com/sample/fb7957ee7d9e7b26f7e971108150f05c/Konachan.com%20-%20304389%20sample.jpg',
  'https://konachan.com/jpeg/c020568ac67e2c1b86ee56cf1594f6bb/Konachan.com%20-%20304342%20blue_eyes%20blush%20breasts%20chinese_dress%20dress%20fellatio%20long_hair%20nipples%20no_bra%20nopan%20penis%20purple_hair%20pussy%20sex%20twintails%20uncensored%20zuo_wei_er.jpg',
  'https://konachan.com/jpeg/e293bcb5f8baffb95660f00221615d9a/Konachan.com%20-%20304128%20anus%20ass%20blue_eyes%20blush%20breasts%20catgirl%20censored%20cosplay%20cunnilingus%20dress%20fellatio%20game_cg%20headband%20long_hair%20nipples%20penis%20pussy%20tail%20thighhighs.jpg',
  'https://konachan.com/jpeg/fdba3a52f6659d02a934ece28e8357d6/Konachan.com%20-%20303095%20anus%20ass%20black_hair%20blush%20breasts%20dress%20fellatio%20gloves%20long_hair%20neocoill%20nipples%20penis%20purple_eyes%20pussy%20sex%20uncensored%20waifu2x%20watermark%20wink.jpg',
  'https://konachan.com/sample/de5266077a6bdc0b5ff4cbafd769a1d7/Konachan.com%20-%20303287%20sample.jpg',
  'https://konachan.com/sample/a26adbcd771dbce3b9ee23bb6ea23553/Konachan.com%20-%20303451%20sample.jpg',
  'https://konachan.com/image/47a3dc8079eaf6769d0be6d88b33d20a/Konachan.com%20-%20302206%20breasts%20brown_eyes%20brown_hair%20censored%20computer%20fellatio%20navel%20nipples%20nude%20penis%20pubic_hair%20pussy%20sex%20short_hair%20shungikuten%20spread_legs.jpg',
  'https://konachan.com/jpeg/403354ba220e70b078c527a6f13f90b6/Konachan.com%20-%20300981%20blue_eyes%20bow%20close%20fellatio%20handjob%20long_hair%20neocoill%20orange_hair%20penis%20ponytail%20river_city_girls%20uncensored%20waifu2x%20watermark.jpg',
  'https://konachan.com/image/13d7298aa4e20bf3e0085e72fc986791/Konachan.com%20-%20295618%20censored%20fellatio%20fingering%20jpeg_artifacts%20munashi_mujou%20no_bra%20nopan%20original%20penis%20pussy%20school_uniform.jpg',
  'https://konachan.com/image/a36fd99e28c693036a13c5ff4b6c6947/Konachan.com%20-%20295519%20anal%20anthropomorphism%20breasts%20censored%20fellatio%20group%20kantai_collection%20kashima_%28kancolle%29%20nipples%20nironiro%20nude%20sex.jpg',
  'https://konachan.com/sample/75f9da00eac3de0294fdd731274192ed/Konachan.com%20-%20294796%20sample.jpg',
  'https://konachan.com/sample/fb540e3bc9c5e67e210dfbb45b93b0b5/Konachan.com%20-%20294128%20sample.jpg',
  'https://konachan.com/sample/40c947426130d0390c7147a9263b183e/Konachan.com%20-%20290991%20sample.jpg',
  'https://konachan.com/sample/f9fa53d9c84cb91e888ffebbaadb60dd/Konachan.com%20-%20314894%20sample.jpg',
  'https://konachan.com/sample/4eb3474d10f12495a2be3e182cbf7e01/Konachan.com%20-%20316619%20sample.jpg',
  'https://konachan.com/sample/08bb82891f6c6d0238942531c179dd69/Konachan.com%20-%20316316%20sample.jpg',
  'https://konachan.com/image/117b3b27f741563e3cc898b535a9f1fc/Konachan.com%20-%20317353%20anus%20eyepatch%20fischl_%28genshin_impact%29%20genshin_impact%20masturbation%20nipples%20nude%20pussy%20spread_pussy%20third-party_edit%20tttanggvl%20uncensored.jpg',
  'https://konachan.com/image/4b81b9d411dc35ba1e296f00054000c5/Konachan.com%20-%20317350%20barbara_%28genshin_impact%29%20censored%20genshin_impact%20long_hair%20penis%20pussy%20sex%20skirt_lift%20twintails%20vierzeck%20wink.jpg',
  'https://konachan.com/image/2e62ca6980a2c2cd77a97a7923d7de08/Konachan.com%20-%20317345%20animal_ears%20barefoot%20bell%20bow%20breasts%20brown_hair%20building%20choker%20flowers%20grass%20long_hair%20nipples%20original%20pussy%20tail%20tree%20uncensored%20yellow_eyes.jpg',
  'https://konachan.com/sample/4a0f6bb2cf85559ec865da7b2ddf2547/Konachan.com%20-%20317339%20sample.jpg',
  'https://konachan.com/sample/440a7610b93d91ab093544a89089c2e7/Konachan.com%20-%20317337%20sample.jpg',
  'https://konachan.com/sample/ea55561790e0fdc8ea63b1f54c1fbda3/Konachan.com%20-%20317328%20sample.jpg',
  'https://konachan.com/sample/2b26ab530b7c6f015873004040e4ae60/Konachan.com%20-%20317285%20sample.jpg',
  'https://konachan.com/sample/e6970436ee2b650d3fcde3cb4210e6f2/Konachan.com%20-%20317290%20sample.jpg',
  'https://konachan.com/sample/e3747d62ab22fe9511124268c63be7c9/Konachan.com%20-%20317222%20sample.jpg',
  'https://konachan.com/sample/cffb8dd3fdd559af7ac39297f7cab4cc/Konachan.com%20-%20317167%20sample.jpg',
  'https://konachan.com/sample/5c9c32ad5b7624d0c2baa8f298c31188/Konachan.com%20-%20317101%20sample.jpg',
  'https://konachan.com/sample/ba3859ae1511e240a88daccaf7a04573/Konachan.com%20-%20317063%20sample.jpg',
  'https://konachan.com/jpeg/448e0c4705f456978b5e2c901493471f/Konachan.com%20-%20316847%20cropped%20game_cg%20hentai_girl_hime%20tagme_%28artist%29%20tagme_%28character%29%20uncensored.jpg',
  'https://konachan.com/sample/36f0c0e075865ef92a4f72ca379ddcc7/Konachan.com%20-%20316955%20sample.jpg',
  'https://konachan.com/sample/747b76bfb23f7903019da58fb09bea9b/Konachan.com%20-%20316633%20sample.jpg',
  'https://konachan.com/sample/52730995ccd5136bb6c8524ab7363396/Konachan.com%20-%20316634%20sample.jpg',
  'https://konachan.com/sample/f855a318c6e1d15cf2762b075a80d36f/Konachan.com%20-%20316712%20sample.jpg',
];

// ── Pool 2: pinimg anime/hot images (lighter pool) ───────
const PINIMG_POOL = [
  'https://i.pinimg.com/236x/3c/03/c1/3c03c1a091ac6b6800ec9c16989ef796.jpg',
  'https://i.pinimg.com/236x/c1/d7/d8/c1d7d8e3190475a49805f08ab1374616.jpg',
  'https://i.pinimg.com/236x/01/c0/4b/01c04bb565a22964d40a0dabe5125bc5.jpg',
  'https://i.pinimg.com/236x/a7/d0/b7/a7d0b7018e68befe4d55a991c64c7a4a.jpg',
  'https://i.pinimg.com/236x/bf/7c/4d/bf7c4dcc62230bf25a9fee37d8eecc44.jpg',
  'https://i.pinimg.com/236x/89/3d/d9/893dd90d89d908d4dc87421f1c34c582.jpg',
  'https://i.pinimg.com/236x/be/bb/11/bebb111a12f7d7f4582f83a9951d17fb--cartoon-girls-anime-girls.jpg',
  'https://i.pinimg.com/474x/ec/3f/bb/ec3fbb0e9474635531a1ec92f278bcbe.jpg',
  'https://i.pinimg.com/236x/d5/3e/6e/d53e6eb1943770b6aab2d9af11d7da90.jpg',
  'https://i.pinimg.com/474x/9b/3b/a1/9b3ba119c7dad7f8c0699e4aaeaeaaf3.jpg',
  'https://i.pinimg.com/236x/c7/40/7e/c7407e396dafc82c990e8edfb1762c45--anime.jpg',
  'https://i.pinimg.com/474x/79/76/d0/7976d0e1d79a79981982039eccdb6ee0.jpg',
  'https://i.pinimg.com/originals/72/cc/56/72cc5683fc24a2ea09fac0f058287ecc.jpg',
  'https://i.pinimg.com/736x/c0/54/30/c05430d7980495c9722b7832a6f8d57f.jpg',
  'https://i.pinimg.com/236x/d0/85/d7/d085d73ca48e144cc129779127efe039--anime-hot-manga-anime.jpg',
  'https://i.pinimg.com/236x/5b/d5/92/5bd5920d0f0261ad820c4ec03feb2606.jpg',
  'https://i.pinimg.com/originals/ea/63/ea/ea63ea90a0ef21b660ce3cc3307ec9c2.png',
  'https://i.pinimg.com/originals/ed/ef/b4/edefb45a89adc0703faabd46a103aa8a.jpg',
  'https://i.pinimg.com/originals/cd/ab/11/cdab11151d190db3ab961a38cf8c6a3d.jpg',
  'https://i.pinimg.com/236x/50/33/c0/5033c09feaabe352b01b5ea776a7c33f.jpg',
  'https://i.pinimg.com/474x/1a/c6/f0/1ac6f037012c89c11e536dec800566e1--hot-anime-anime-girls.jpg',
  'https://i.pinimg.com/originals/91/70/d0/9170d099128a8d9eba606f2f7dc4cce7.png',
  'https://i.pinimg.com/280x280_RS/06/b1/4f/06b14ffb720e9afcd3894334467fbbe5.jpg',
  'https://i.pinimg.com/564x/78/e7/4d/78e74d5380f1f4fa072423515c250902.jpg',
  'https://i.pinimg.com/474x/21/88/78/2188786d9f6782175b63eda6d9f6e7ee.jpg',
  'https://i.pinimg.com/originals/5d/91/d4/5d91d44fbdfac4db3ce1924f202a9d5e.jpg',
  'https://i.pinimg.com/564x/10/ee/e2/10eee28cb5bd29a8edba43ba9a7ceee6.jpg',
  'https://i.pinimg.com/originals/1d/7c/46/1d7c462373bf395dfcce401e2de155a9.jpg',
  'https://i.pinimg.com/originals/08/49/21/08492107aba5784c15326c86e93eede7.jpg',
  'https://i.pinimg.com/474x/2c/80/cc/2c80ccaefbfe76e064d468b27e943eb1.jpg',
  'https://i.pinimg.com/736x/f1/50/85/f15085cd3e9ccbb02e181564f3522871.jpg',
  'https://i.pinimg.com/originals/c4/6a/1e/c46a1ef1caafea1e9072003a50004dcc.jpg',
  'https://i.pinimg.com/236x/3c/b4/db/3cb4db66cb8417a505c6f8541509839f.jpg',
  'https://i.pinimg.com/originals/57/27/96/5727967a6eacd7e31da3fb8c7fb61312.jpg',
  'https://i.pinimg.com/236x/d8/b6/17/d8b617d4945149166eca4619ae68bb16--ecchi-girl-milk.jpg',
  'https://i.pinimg.com/originals/bd/13/4e/bd134e3ec32c16fbc729e098f1829d69.png',
  'https://i.pinimg.com/originals/14/af/a3/14afa3aa51ea205722e3a8bf2a2f29da.jpg',
  'https://i.pinimg.com/originals/df/bb/4a/dfbb4ac1a8ae03cd3cd435391f463925.jpg',
  'https://i.pinimg.com/736x/96/1e/04/961e04b899a53ee8a26f6d409998ac24.jpg',
  'https://i.pinimg.com/236x/1d/18/a8/1d18a80e4ba325093ae6cad3d44a7679.jpg',
  'https://i.pinimg.com/236x/55/98/41/559841380e4436f4423aeaf9749cf876--anime-hot-anime-sexy.jpg',
  'https://i.pinimg.com/originals/fb/5b/27/fb5b27c4da3304222289bf065b82fd16.jpg',
  'https://i.pinimg.com/564x/91/3b/f5/913bf5ba9c5caca5387b4e575d456f65.jpg',
  'https://i.pinimg.com/474x/e2/02/fd/e202fdf9a9c4833cd9582bafc8d8b820.jpg',
  'https://i.pinimg.com/236x/4a/2a/b7/4a2ab78e2ad5f4753ad3235306b5b7d9--anime-hot-manga-anime.jpg',
  'https://i.pinimg.com/originals/d0/45/f5/d045f5cda6c6cf1ff330c8fb6384907c.jpg',
  'https://i.pinimg.com/originals/fe/ee/c5/feeec5d921e037e08c983c734b637de9.jpg',
  'https://i.pinimg.com/236x/22/ff/b8/22ffb8ae62550262d16613cc8d78b1e9.jpg',
  'https://i.pinimg.com/236x/ed/79/85/ed7985597b04a0ccc3e7c842992d1620.jpg',
  'https://i.pinimg.com/originals/96/2a/f6/962af6273eedea908a86a581816b3fb7.jpg',
  'https://i.pinimg.com/originals/71/73/9a/71739a42ad1b0e477c5bbd9b65bce3d5.jpg',
  'https://i.pinimg.com/originals/00/72/59/007259d94c1c01659a52ae1c476a91f1.jpg',
  'https://i.pinimg.com/originals/59/a4/7a/59a47ae5afbb63aefe8aae52d316ee9b.jpg',
  'https://i.pinimg.com/originals/8a/a5/fe/8aa5fe40bee0dec87d640b4f2831ecc4.jpg',
  'https://i.pinimg.com/474x/e2/b1/25/e2b125c64175ab3c048b31a970b520c2.jpg',
  'https://i.pinimg.com/originals/e2/bf/a9/e2bfa9da40b841d66748afd1cab5630e.jpg',
  'https://i.pinimg.com/originals/1b/21/1b/1b211bce95e951ad6babfb004dbdbb5f.jpg',
  'https://i.pinimg.com/736x/b2/b2/52/b2b252f02d4d2695527ddc9e921c2adb.jpg',
  'https://i.pinimg.com/originals/3f/7e/f6/3f7ef6479559b99e3748fea6f56ac77d.png',
  'https://i.pinimg.com/originals/fb/b6/1a/fbb61aec8f769872a165bc4300e468e1.jpg',
  'https://i.pinimg.com/236x/29/bc/d8/29bcd89ae8347de18d92e43a91fdf7de.jpg',
  'https://i.pinimg.com/originals/f2/a3/10/f2a310e9f4dfd3591b40453ed77ac4ed.jpg',
  'https://i.pinimg.com/originals/6b/97/20/6b972052bfdaf2173ad924ef4bdff1ab.jpg',
  'https://i.pinimg.com/736x/ce/2c/a1/ce2ca19263f7f34e0705d4555e441e4d.jpg',
  'https://i.pinimg.com/736x/e4/06/7e/e4067ed35c9b7ab8e09c3637abe65792.jpg',
  'https://i.pinimg.com/originals/a8/84/98/a88498aa9986b22fc07df3e79e44a87a.jpg',
  'https://i.pinimg.com/originals/46/0d/ae/460dae5d98304d007531aaabc25cfdc7.png',
  'https://i.pinimg.com/originals/0f/19/57/0f1957362f393a1ead37e73227915eaa.jpg',
  'https://i.pinimg.com/originals/ab/38/c0/ab38c099921c5e3ad3e43c801d8f3047.jpg',
  'https://i.pinimg.com/236x/b9/17/e3/b917e3496f53cfb0b212a813316f068f.jpg',
  'https://i.pinimg.com/originals/55/4b/be/554bbe268157a394975511a08324914a.jpg',
  'https://i.pinimg.com/236x/25/41/e4/2541e4d4e1002007b1947395f25f2925--adult-cartoons-sexy-cartoons.jpg',
  'https://i.pinimg.com/236x/7a/f3/87/7af387239f544956f4df7a0811fb9611.jpg',
  'https://i.pinimg.com/236x/fd/7e/ec/fd7eecaf0b6511c116814989155bd067--demon-girl-garter-belts.jpg',
  'https://i.pinimg.com/originals/16/1e/73/161e7352cfa5fdf21d0ded89a1c9fddd.jpg',
  'https://i.pinimg.com/736x/fa/86/54/fa8654ec4f6b301392b394d61de80f4e.jpg',
  'https://i.pinimg.com/564x/f9/aa/ab/f9aaab976830fa2b99797953fa0333b1.jpg',
  'https://i.pinimg.com/236x/92/d6/9d/92d69d36efd768372f9ebfeb15f25df1.jpg',
  'https://i.pinimg.com/736x/8e/00/3b/8e003b071c0972f45e22dd6e89b41e7f.jpg',
  'https://i.pinimg.com/originals/93/da/e8/93dae8d76fb81d3ee3837126ba3690c1.jpg',
  'https://i.pinimg.com/236x/ff/ea/c1/ffeac12c23f7585d08849ee5da788b62--sexy-girls-blog-entry.jpg',
  'https://i.pinimg.com/originals/e9/48/31/e94831c98f948867662edc56500385bd.jpg',
  'https://i.pinimg.com/originals/c1/6b/ae/c16bae468ebd6cf5e3c2d9ca716bc97d.jpg',
  'https://i.pinimg.com/originals/94/9e/b5/949eb540e8835edd71da8a03a0f37919.jpg',
  'https://i.pinimg.com/originals/fa/0e/be/fa0ebe46d20523dea98e699588c0ddcf.jpg',
];

function pick(pool) {
  return pool[Math.floor(Math.random() * pool.length)];
}

async function downloadBuffer(url) {
  const res = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 20_000,
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  return Buffer.from(res.data);
}

async function sendFromPool(ctx, cmd, pool, label) {
  if (isOnCooldown(ctx.sender)) return ctx.reply('⏳ 3 second wait karo.');
  await ctx.react('🔞');

  const url = pick(pool);
  logger.info(`[nsfw2:${cmd}] url → ${url}`);

  let buf;
  try {
    buf = await downloadBuffer(url);
  } catch (e) {
    logger.error(`[nsfw2:${cmd}] download fail: ${e.message}`);
    return ctx.reply(`❌ Download fail: ${e.message}`);
  }

  try {
    await ctx.send({
      image: buf,
      caption: `🔞 *${label}*\n> 💫 _POWERED BY ARSLAN MD_ 💫`,
      mimetype: 'image/jpeg',
    });
  } catch (e) {
    logger.error(`[nsfw2:${cmd}] send fail: ${e.message}`);
    await ctx.reply(`❌ Error: ${e.message}`);
  }
}

export const nsfw2 = {
  name: 'nsfw2',
  async run(ctx) {
    const pool = Math.random() < 0.5 ? KONACHAN_POOL : PINIMG_POOL;
    await sendFromPool(ctx, 'nsfw2', pool, '🔞 NSFW2');
  },
};

export const konachan = {
  name: 'konachan',
  async run(ctx) {
    await sendFromPool(ctx, 'konachan', KONACHAN_POOL, '🎌 Konachan');
  },
};

export const animehot = {
  name: 'animehot',
  aliases: ['hotanime'],
  async run(ctx) {
    await sendFromPool(ctx, 'animehot', PINIMG_POOL, '🔥 Anime Hot');
  },
};
