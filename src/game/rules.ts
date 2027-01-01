import type { CoupleActivityKind, FishRarity, TargetFps, TimeMoodId } from './protocol';

export interface Vec2 {
  x: number;
  z: number;
}

export interface IslandCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  biome?: 'pine' | 'sakura' | 'maple' | 'willow' | 'mixed';
}

export interface WorldRegion {
  id: string;
  name: string;
  x: number;
  z: number;
  tagline: string;
}

export interface GateDefinition {
  id: string;
  label: string;
  regionId: string;
  x: number;
  z: number;
  radius: number;
  heading: number;
}

export interface StoryChoice {
  label: string;
  response: string;
  keepsake: string;
}

export interface StoryChapter {
  id: string;
  gateId: string;
  number: string;
  title: string;
  regionName: string;
  excerpt: string;
  quote: string;
  choices: [StoryChoice, StoryChoice];
}

export interface TelepathyQuestion {
  id: string;
  prompt: string;
  options: [string, string];
  matchNote: string;
  diffNote: string;
}

export interface MoodPreset {
  id: TimeMoodId;
  label: string;
  nextId: TimeMoodId;
  sunElevation: number;
  sunAzimuth: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fogColor: string;
  fogDensity: number;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  waterDeep: string;
  waterShallow: string;
  lanternGlow: number;
  starVisibility: number;
  exposure: number;
}

// Vast open-world archipelago lake (over 10× previous navigable area!)
export const WORLD_RADIUS = 220;
export const BOAT_RADIUS = 2.0;
export const MAX_BOAT_SPEED = 14.5;
export const WATER_DRAG = 0.935;
export const ANGULAR_DRAG = 0.87;
export const SYNC_WINDOW_MS = 1400;

export const MOOD_ORDER: TimeMoodId[] = ['sunset', 'twilight', 'night'];

export const MOOD_PRESETS: Record<TimeMoodId, MoodPreset> = {
  sunset: {
    id: 'sunset',
    label: 'Hoàng hôn vàng',
    nextId: 'twilight',
    sunElevation: 0.12,
    sunAzimuth: 0.24,
    sunColor: '#ffbe78',
    sunIntensity: 3.15,
    hemiSky: '#829ec8',
    hemiGround: '#2f2926',
    hemiIntensity: 0.78,
    fogColor: '#b99f9a',
    fogDensity: 0.0038,
    skyTop: '#162849',
    skyMid: '#6f4e68',
    skyHorizon: '#eba36e',
    waterDeep: '#081d34',
    waterShallow: '#1a4866',
    lanternGlow: 1.9,
    starVisibility: 0.0,
    exposure: 1.04,
  },
  twilight: {
    id: 'twilight',
    label: 'Chạng vạng tím',
    nextId: 'night',
    sunElevation: 0.03,
    sunAzimuth: 0.28,
    sunColor: '#ff8e70',
    sunIntensity: 1.85,
    hemiSky: '#5c6aa0',
    hemiGround: '#1a1a2a',
    hemiIntensity: 0.68,
    fogColor: '#3f3d62',
    fogDensity: 0.0042,
    skyTop: '#0d1430',
    skyMid: '#3f3360',
    skyHorizon: '#bd7272',
    waterDeep: '#061224',
    waterShallow: '#152d48',
    lanternGlow: 2.65,
    starVisibility: 0.68,
    exposure: 1.02,
  },
  night: {
    id: 'night',
    label: 'Đêm đèn lồng',
    nextId: 'sunset',
    sunElevation: 0.34,
    sunAzimuth: -0.25,
    sunColor: '#b9ccee',
    sunIntensity: 1.32,
    hemiSky: '#354972',
    hemiGround: '#0e131e',
    hemiIntensity: 0.64,
    fogColor: '#0e1829',
    fogDensity: 0.0045,
    skyTop: '#040914',
    skyMid: '#0d192e',
    skyHorizon: '#223656',
    waterDeep: '#040b17',
    waterShallow: '#0c1f36',
    lanternGlow: 3.45,
    starVisibility: 1.0,
    exposure: 1.02,
  },
};

export const WORLD_REGIONS: WorldRegion[] = [
  { id: 'bridge', name: 'Cầu Vòm Đá', x: 0, z: -12, tagline: 'Nơi nhịp chèo đầu tiên gặp nhau' },
  { id: 'sakura', name: 'Vịnh Hoa Đào', x: -86, z: -40, tagline: 'Mưa cánh hoa rơi trên mặt gương hồng' },
  { id: 'shrine', name: 'Đền Cổ Giữa Hồ', x: 0, z: -122, tagline: 'Cổng đỏ soi bóng ngàn năm bình yên' },
  { id: 'lighthouse', name: 'Mũi Hải Đăng', x: 118, z: 24, tagline: 'Luồng sáng ấm dẫn lối giữa chiều buông' },
  { id: 'moon', name: 'Đảo Trăng Khuyết', x: -18, z: 128, tagline: 'Vịnh lặng và thác sương phía nam' },
];

export const ISLAND_COLLIDERS: IslandCollider[] = [
  // Central sanctuary & starting stone bridge bay
  { id: 'island-pier-east', x: 35, z: -6, radius: 13.5, height: 14, biome: 'mixed' },
  { id: 'karst-north-west', x: -38, z: -42, radius: 15.5, height: 17, biome: 'willow' },
  { id: 'karst-north-east', x: 30, z: -40, radius: 14.5, height: 21, biome: 'pine' },
  { id: 'karst-west', x: -50, z: 12, radius: 13.5, height: 15, biome: 'sakura' },
  { id: 'islet-left', x: -17, z: -12, radius: 3.6, height: 1.8 },
  { id: 'islet-right', x: 18, z: 12, radius: 3.4, height: 1.7 },
  { id: 'bridge-pier-west', x: -11.5, z: -24, radius: 3.6, height: 4.5 },
  { id: 'bridge-pier-east', x: 11.5, z: -24, radius: 3.6, height: 4.5 },

  // Region 2: Vịnh Hoa Đào (Sakura & Weeping Willows West)
  { id: 'sakura-cliff-a', x: -118, z: -32, radius: 19, height: 20, biome: 'sakura' },
  { id: 'sakura-cliff-b', x: -98, z: -76, radius: 16, height: 18, biome: 'sakura' },
  { id: 'sakura-willow-isle', x: -72, z: -6, radius: 8.5, height: 4.5, biome: 'willow' },
  { id: 'sakura-small-a', x: -84, z: -56, radius: 4.2, height: 2.1 },

  // Region 3: Đền Cổ Giữa Hồ & Rừng Lá Đỏ (North Shrine & Autumn Maples)
  { id: 'shrine-island', x: 0, z: -158, radius: 22, height: 16, biome: 'maple' },
  { id: 'maple-ridge-west', x: -58, z: -118, radius: 19, height: 22, biome: 'maple' },
  { id: 'maple-ridge-east', x: 58, z: -116, radius: 18, height: 20, biome: 'maple' },
  { id: 'shrine-islet-w', x: -24, z: -126, radius: 4.0, height: 2.0 },
  { id: 'shrine-islet-e', x: 24, z: -126, radius: 4.0, height: 2.0 },

  // Region 4: Mũi Hải Đăng Hoàng Hôn (Eastern Lighthouse Cape)
  { id: 'lighthouse-cape', x: 126, z: 24, radius: 19, height: 15, biome: 'pine' },
  { id: 'cape-ridge-north', x: 112, z: -42, radius: 20, height: 25, biome: 'pine' },
  { id: 'cape-stack-south', x: 108, z: 74, radius: 15, height: 19, biome: 'mixed' },
  { id: 'east-islet', x: 76, z: 16, radius: 4.2, height: 2.0 },

  // Region 5: Đảo Trăng Khuyết & Thác Sương (Southern Crescent Lagoon)
  { id: 'moon-crescent-w', x: -74, z: 108, radius: 22, height: 21, biome: 'willow' },
  { id: 'waterfall-cliff', x: 64, z: 130, radius: 24, height: 32, biome: 'pine' },
  { id: 'south-archipelago-a', x: -26, z: 156, radius: 14, height: 12, biome: 'sakura' },
  { id: 'south-archipelago-b', x: 34, z: 78, radius: 13, height: 13, biome: 'maple' },
  { id: 'south-islet', x: -16, z: 92, radius: 4.1, height: 1.9 },
];

export const LANTERN_GATES: GateDefinition[] = [
  { id: 'gate-start', label: 'Cửa Khởi Hành', regionId: 'bridge', x: 0, z: 4, radius: 4.8, heading: 0 },
  { id: 'gate-bridge', label: 'Cầu Vòm Đá', regionId: 'bridge', x: 0, z: -24, radius: 5.2, heading: 0 },
  { id: 'gate-pavilion', label: 'Đình Gió Hoàng Hôn', regionId: 'bridge', x: 16, z: -12, radius: 4.8, heading: 0.9 },
  { id: 'gate-sakura', label: 'Vịnh Hoa Đào', regionId: 'sakura', x: -76, z: -34, radius: 5.4, heading: -0.9 },
  { id: 'gate-maple', label: 'Rừng Lá Đỏ', regionId: 'shrine', x: -42, z: -88, radius: 5.4, heading: -0.5 },
  { id: 'gate-torii', label: 'Cổng Đỏ Đền Cổ', regionId: 'shrine', x: 0, z: -116, radius: 6.0, heading: 0 },
  { id: 'gate-lighthouse', label: 'Mũi Hải Đăng', regionId: 'lighthouse', x: 96, z: 18, radius: 5.6, heading: 1.2 },
  { id: 'gate-moon', label: 'Đảo Trăng Khuyết', regionId: 'moon', x: -24, z: 112, radius: 5.6, heading: 2.2 },
  { id: 'gate-waterfall', label: 'Thác Sương Bình Yên', regionId: 'moon', x: 46, z: 108, radius: 5.6, heading: 1.6 },
  { id: 'gate-horizon', label: 'Bến Đỗ Vĩnh Cửu', regionId: 'moon', x: 0, z: 162, radius: 6.2, heading: Math.PI },
];

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'ch-1',
    gateId: 'gate-start',
    number: 'Chương I',
    title: 'Lời Hẹn Bên Cầu Đá',
    regionName: 'Cầu Vòm Đá',
    excerpt:
      'Chiếc thuyền gỗ rời bến khi ánh hoàng hôn vừa rót mật xuống mặt hồ. Giữa ngàn vạn ngọn hoa đăng trôi chậm, tay hai bạn chạm nhẹ lên mái chèo — chuyến hải trình ký ức chính thức bắt đầu.',
    quote: '“Có những buổi chiều, chỉ cần ngồi chung một con thuyền là đủ bình yên cả một đời.”',
    choices: [
      {
        label: 'Khẽ nắm tay người thương trước khi chèo',
        response: 'Cả hai mỉm cười, hơi ấm lòng bàn tay còn dịu hơn ánh nắng cuối ngày.',
        keepsake: 'Sợi chỉ đỏ buộc mái chèo',
      },
      {
        label: 'Cùng ngân nga một khúc hát nhỏ',
        response: 'Tiếng hát tan trên làn nước gợn, gọi đàn đom đóm sáng bừng hai bờ đá.',
        keepsake: 'Bản nhạc chiều vàng',
      },
    ],
  },
  {
    id: 'ch-2',
    gateId: 'gate-bridge',
    number: 'Chương II',
    title: 'Nhịp Chèo Đồng Điệu',
    regionName: 'Cầu Vòm Đá',
    excerpt:
      'Dưới vòm đá rêu phong hàng trăm năm tuổi, ánh đèn vàng rủ xuống mặt nước tạo thành tấm gương dài vô tận. Mỗi nhịp chèo hòa làm một đẩy thuyền lướt qua vòm cầu cổ kính.',
    quote: '“Người ta đi qua cầu để sang bờ bên kia, còn hai ta đi dưới vòm cầu để tìm thấy nhau.”',
    choices: [
      {
        label: 'Để thuyền trôi chậm ngắm ánh đèn phản chiếu',
        response: 'Thời gian như dừng lại trong giây lát, chỉ còn tiếng sóng vỗ dịu dàng.',
        keepsake: 'Phiến đá khắc tên đôi',
      },
      {
        label: 'Cùng vung mái chèo đón gió lộng',
        response: 'Bọt nước trắng xóa tung lên dưới nắng vàng, rộn ràng tiếng cười.',
        keepsake: 'Giọt sương trên mũi thuyền',
      },
    ],
  },
  {
    id: 'ch-3',
    gateId: 'gate-pavilion',
    number: 'Chương III',
    title: 'Đình Gió Ký Ức',
    regionName: 'Đình Gió Hoàng Hôn',
    excerpt:
      'Đình gỗ tám mái soi bóng bên rặng liễu rủ. Gió hồ khẽ lay những chiếc đèn lồng giấy, gợi lại câu chuyện buổi hẹn đầu tiên khi cả hai vẫn còn ngại ngùng.',
    quote: '“Nếu quay lại ngày đầu gặp gỡ, mình vẫn sẽ chọn nhìn về phía bạn trước tiên.”',
    choices: [
      {
        label: 'Kể lại khoảnh khắc đầu tiên khiến bạn xao xuyến',
        response: 'Đôi mắt người thương ánh lên niềm vui như buổi đầu tiên chạm ánh nhìn.',
        keepsake: 'Tách trà sen ấm',
      },
      {
        label: 'Hứa sẽ quay lại đây vào mùa thu năm sau',
        response: 'Một lời hẹn giản dị nhưng đủ sưởi ấm cả những ngày đông gió lạnh.',
        keepsake: 'Chiếc chuông gió đồng',
      },
    ],
  },
  {
    id: 'ch-4',
    gateId: 'gate-sakura',
    number: 'Chương IV',
    title: 'Vịnh Hoa Đào Mùa Cũ',
    regionName: 'Vịnh Hoa Đào',
    excerpt:
      'Bẻ lái sang phía tây, cả một vùng vịnh mở ra ngập tràn những tán hoa anh đào bung nở. Cánh hoa hồng nhạt theo làn gió bay là là mặt nước, vương cả lên mái tóc người ngồi trước mũi thuyền.',
    quote: '“Mùa hoa đẹp nhất không phải vì cánh hoa hồng, mà vì người đang ngắm nó cùng ta.”',
    choices: [
      {
        label: 'Khẽ gỡ cánh hoa vương trên vai người ấy',
        response: 'Gió như ngừng thổi giữa làn mưa hoa phớt hồng lãng đãng.',
        keepsake: 'Cánh hoa đào ép khô',
      },
      {
        label: 'Hứng đầy lòng bàn tay rồi thả xuống hồ',
        response: 'Đàn cánh hoa xoay tròn nối nhau trôi thành dải lụa mềm.',
        keepsake: 'Lọ thủy tinh cánh hoa',
      },
    ],
  },
  {
    id: 'ch-5',
    gateId: 'gate-maple',
    number: 'Chương V',
    title: 'Rừng Lá Đỏ Hoàng Hôn',
    regionName: 'Đền Cổ Giữa Hồ',
    excerpt:
      'Dọc theo sườn núi phía tây bắc, hàng phong lá đỏ rực cháy dưới tia nắng xiên cuối ngày. Màu hổ phách và đỏ son phản chiếu xuống làn nước xanh thẳm như một bức tranh sơn dầu sống động.',
    quote: '“Có những mùa đi qua thật nhanh, nhưng sắc đỏ của chiều ấy vẫn nằm lại trong tim.”',
    choices: [
      {
        label: 'Nhặt một chiếc lá phong đỏ làm dấu trang kỷ niệm',
        response: 'Mỗi khi mở cuốn nhật ký, hương thu thanh khiết lại ùa về.',
        keepsake: 'Chiếc lá phong đỏ son',
      },
      {
        label: 'Khoác thêm chiếc áo ấm cho người thương',
        response: 'Gió heo may trở nên dịu dàng hẳn khi cả hai tựa vai vào nhau.',
        keepsake: 'Chiếc khăn len màu đất',
      },
    ],
  },
  {
    id: 'ch-6',
    gateId: 'gate-torii',
    number: 'Chương VI',
    title: 'Lời Thề Dưới Cổng Đỏ',
    regionName: 'Đền Cổ Giữa Hồ',
    excerpt:
      'Ngôi đền cổ kính đứng lặng giữa lòng hồ phía bắc, phía trước là cổng đỏ sừng sững soi bóng xuống làn nước yên ả. Nơi đây lưu giữ lời nguyện ước của hàng ngàn cặp đôi đã từng đi qua.',
    quote: '“Không cầu đời không giông bão, chỉ mong dù sóng lớn thế nào vẫn chung một con thuyền.”',
    choices: [
      {
        label: 'Cùng thầm nguyện cho hành trình phía trước',
        response: 'Chiếc đèn lồng giữa cổng khẽ rung lên như lời chúc phúc âm thầm.',
        keepsake: 'Bùa gỗ bình an đôi',
      },
      {
        label: 'Rung nhẹ tiếng chuông nguyện ước bên bờ đá',
        response: 'Âm thanh vang xa vọng khắp bốn mặt núi non mờ sương.',
        keepsake: 'Sợi dây lụa cầu duyên',
      },
    ],
  },
  {
    id: 'ch-7',
    gateId: 'gate-lighthouse',
    number: 'Chương VII',
    title: 'Ngọn Đèn Giữa Đại Dương',
    regionName: 'Mũi Hải Đăng',
    excerpt:
      'Phía đông xa xôi là mũi đá vươn ra mặt nước mênh mông. Ngọn hải đăng cổ quay đều luồng sáng ấm áp, quét qua mặt sóng lung linh như bàn tay dẫn đường cho những trái tim đang tìm về bến đỗ.',
    quote: '“Giữa thế giới rộng lớn vô chừng, ánh đèn của bạn chính là phương hướng của riêng mình.”',
    choices: [
      {
        label: 'Ngồi sát nhau đón tia sáng hải đăng quét qua',
        response: 'Trong khoảnh khắc bừng sáng, chỉ có nụ cười hai bạn là rực rỡ nhất.',
        keepsake: 'La bàn đồng nhỏ',
      },
      {
        label: 'Gửi một điều ước theo luồng gió biển phía đông',
        response: 'Ngọn gió mang theo hương muối nhẹ và lời thì thầm bay thật xa.',
        keepsake: 'Vỏ ốc ngọc biển đông',
      },
    ],
  },
  {
    id: 'ch-8',
    gateId: 'gate-moon',
    number: 'Chương VIII',
    title: 'Vầng Trăng Khuyết Đôi Ta',
    regionName: 'Đảo Trăng Khuyết',
    excerpt:
      'Vịnh phía nam cong như dáng vầng trăng khuyết. Khi hoàng hôn dịu xuống, rặng liễu và mặt hồ tĩnh lặng phản chiếu trọn vẹn ánh sao trời và những ngọn đèn lồng bập bềnh.',
    quote: '“Trăng trên trời có lúc tròn lúc khuyết, còn lòng mình hướng về bạn thì chẳng đổi thay.”',
    choices: [
      {
        label: 'Đếm xem có bao nhiêu ngôi sao rơi xuống mặt hồ',
        response: 'Đếm mãi không xuể, chỉ thấy đáy mắt nhau còn lấp lánh hơn cả trời sao.',
        keepsake: 'Mảnh gương ánh trăng',
      },
      {
        label: 'Ngả đầu vào vai nhau lắng nghe gió đêm',
        response: 'Sự im lặng dịu êm giữa hai người thương nhau còn sâu lắng hơn ngàn lời nói.',
        keepsake: 'Đèn lồng giấy trăng rằm',
      },
    ],
  },
  {
    id: 'ch-9',
    gateId: 'gate-waterfall',
    number: 'Chương IX',
    title: 'Thác Sương Bình Yên',
    regionName: 'Đảo Trăng Khuyết',
    excerpt:
      'Từ vách đá cao sừng sững, dòng thác bạc đổ xuống tạo thành màn sương mỏng phản chiếu cầu vồng hoàng hôn. Mọi mệt mỏi của ngày dài như được gột rửa sạch trong hơi nước mát lành.',
    quote: '“Bình yên đôi khi chỉ là nghe tiếng nước chảy bên tai và biết có người vẫn đợi mình.”',
    choices: [
      {
        label: 'Chèo sát màn sương đón hơi nước mát',
        response: 'Những giọt sương li ti lấp lánh đậu trên đôi tay đang nắm chặt.',
        keepsake: 'Viên cuội mài nhẵn',
      },
      {
        label: 'Dừng lại hít thở sâu và ghi nhớ mùi hương rừng thông',
        response: 'Cả hai lưu giữ trọn vẹn vẻ đẹp hoang sơ ấy vào trí nhớ.',
        keepsake: 'Quả thông rừng nam',
      },
    ],
  },
  {
    id: 'ch-10',
    gateId: 'gate-horizon',
    number: 'Chương X',
    title: 'Bến Đỗ Vĩnh Cửu',
    regionName: 'Chân Trời Hoàng Hôn',
    excerpt:
      'Bạn đã đi qua cả năm vùng hồ, từ cầu vòm đá cổ đến rừng hoa đào, cổng đỏ linh thiêng, ngọn hải đăng xa và vịnh thác sương. Phía trước là chân trời rộng mở — nơi câu chuyện của hai bạn sẽ còn viết tiếp mãi mãi.',
    quote: '“Chuyến đi này khép lại ở đây, nhưng hành trình bên nhau thì chưa bao giờ có hồi kết.”',
    choices: [
      {
        label: 'Cùng thả một ngọn đèn lớn lên tận trời cao',
        response: 'Chiếc đèn hòa vào dải ngân hà rực sáng, đánh dấu một hành trình trọn vẹn.',
        keepsake: 'Hộp thư ký ức vàng',
      },
      {
        label: 'Xoay mũi thuyền tiếp tục khám phá tự do',
        response: 'Mặt hồ vẫn mênh mông lắm — hãy tận hưởng từng phút giây bên nhau nhé!',
        keepsake: 'Chìa khóa bến đỗ',
      },
    ],
  },
];

export const TELEPATHY_QUESTIONS: TelepathyQuestion[] = [
  {
    id: 'q-date-spot',
    prompt: 'Buổi hẹn lý tưởng cuối tuần của hai đứa là?',
    options: ['Ngồi thuyền ngắm hoàng hôn', 'Dạo phố đêm và uống cà phê'],
    matchNote: 'Hai trái tim cùng một nhịp thở!',
    diffNote: 'Khác biệt chút thôi — hẹn đi cả hai nhé!',
  },
  {
    id: 'q-memory',
    prompt: 'Điều nhỏ bé nào làm đối phương mỉm cười nhanh nhất?',
    options: ['Một cái ôm thật chặt bất ngờ', 'Lời nhắn hỏi thăm giữa ngày'],
    matchNote: 'Quá hiểu nhau rồi — đúng chuẩn tâm đầu ý hợp!',
    diffNote: 'Bí mật đã bật mí — thử làm cả hai điều nhé!',
  },
  {
    id: 'q-travel',
    prompt: 'Chuyến đi kế tiếp hai đứa sẽ chọn nơi nào?',
    options: ['Biển xanh lộng gió lúc bình minh', 'Cao nguyên mờ sương đêm se lạnh'],
    matchNote: 'Chốt kèo luôn — xách balo lên thôi!',
    diffNote: 'Lần này lên núi, lần sau xuống biển nha!',
  },
  {
    id: 'q-wish',
    prompt: 'Nếu thả một chiếc đèn ước nguyện ngay lúc này, điều ước sẽ hướng về?',
    options: ['Bình an và sức khỏe mỗi ngày', 'Thật nhiều chuyến đi cùng nhau'],
    matchNote: 'Một lời ước chung — đèn sẽ bay thật cao!',
    diffNote: 'Hai điều ước ghép lại thành trọn vẹn!',
  },
  {
    id: 'q-song',
    prompt: 'Âm thanh nào hợp nhất với khoảnh khắc hai đứa ngồi cạnh nhau?',
    options: ['Tiếng sóng nước vỗ nhẹ mạn thuyền', 'Bản piano không lời êm dịu'],
    matchNote: 'Cùng một tần số bình yên!',
    diffNote: 'Nghe sóng hòa cùng giai điệu càng thêm tình!',
  },
  {
    id: 'q-season',
    prompt: 'Mùa nào hai đứa thấy lãng mạn nhất trong năm?',
    options: ['Mùa xuân hoa đào phớt hồng', 'Mùa thu lá đỏ gió se lạnh'],
    matchNote: 'Cùng chung một mùa thương!',
    diffNote: 'Xuân ngắm hoa đào, thu ngắm rừng lá đỏ nhé!',
  },
  {
    id: 'q-landmark',
    prompt: 'Nơi nào trên vịnh hồ này hai đứa muốn quay lại nhiều nhất?',
    options: ['Dưới cổng đỏ Đền Cổ Giữa Hồ', 'Bên ngọn Hải Đăng xa xôi'],
    matchNote: 'Tâm hồn đồng điệu tuyệt đối!',
    diffNote: 'Đón hoàng hôn ở hải đăng rồi ghé đền cổ cầu an nhé!',
  },
  {
    id: 'q-promise',
    prompt: 'Sau một ngày thật mệt mỏi, điều hai đứa cần nhất là gì?',
    options: ['Ngồi yên tựa vai nhau chẳng cần nói', 'Kể hết cho nhau nghe chuyện trong ngày'],
    matchNote: 'Đúng kiểu hiểu nhau đến từng ánh mắt!',
    diffNote: 'Nghe kể xong rồi tựa vai ngủ yên nha!',
  },
  {
    id: 'q-sky',
    prompt: 'Bầu trời nào làm hai đứa rung động hơn cả?',
    options: ['Hoàng hôn rực ánh vàng cam', 'Đêm xanh lấp lánh đèn lồng và sao'],
    matchNote: 'Cùng ngắm chung một khung trời mơ mộng!',
    diffNote: 'Ta có cả hoàng hôn lẫn bầu trời sao ngay ở đây!',
  },
  {
    id: 'q-forever',
    prompt: 'Kỷ niệm nào bạn muốn lưu giữ kỹ nhất từ chuyến đi này?',
    options: ['Từng lời ước viết trên đèn trời', 'Cảm giác cùng chèo chung một nhịp'],
    matchNote: 'Cả hai đều là báu vật đáng quý nhất!',
    diffNote: 'Cả lời ước lẫn nhịp chèo đều còn mãi!',
  },
];

export function nextMood(current: TimeMoodId): TimeMoodId {
  return MOOD_PRESETS[current].nextId;
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
}

export function isValidRoomCode(code: string): boolean {
  return /^[A-Z0-9]{4}$/.test(code);
}

export function generateRoomCode(rand: () => number = Math.random): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(rand() * chars.length) % chars.length];
  }
  return out;
}

export function sanitizeDisplayName(raw: string, fallback: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ').slice(0, 18);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function sanitizeWishMessage(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 80);
}

export function findRegionForPosition(x: number, z: number): WorldRegion {
  let closest = WORLD_REGIONS[0];
  let bestDistSq = Infinity;
  for (const r of WORLD_REGIONS) {
    const dx = x - r.x;
    const dz = z - r.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      closest = r;
    }
  }
  return closest;
}

export function findNearestUncompletedGate(
  x: number,
  z: number,
  completedIds: string[] | Set<string>,
  gates: GateDefinition[] = LANTERN_GATES,
): { gate: GateDefinition; distance: number; angle: number } | null {
  const done = completedIds instanceof Set ? completedIds : new Set(completedIds);
  let best: GateDefinition | null = null;
  let bestDistSq = Infinity;
  for (const g of gates) {
    if (done.has(g.id)) continue;
    const dx = g.x - x;
    const dz = g.z - z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      best = g;
    }
  }
  if (!best) return null;
  return {
    gate: best,
    distance: Math.sqrt(bestDistSq),
    angle: Math.atan2(best.x - x, best.z - z),
  };
}

export function isSyncStroke(
  lastOtherStrokeAt: number,
  nowMs: number,
  windowMs: number = SYNC_WINDOW_MS,
): boolean {
  if (lastOtherStrokeAt <= 0) return false;
  return Math.abs(nowMs - lastOtherStrokeAt) <= windowMs;
}

export function calculateStrokeScore(currentStreak: number, isSync: boolean): {
  nextStreak: number;
  pointsAdded: number;
} {
  if (isSync) {
    const nextStreak = Math.min(currentStreak + 1, 20);
    return { nextStreak, pointsAdded: 25 + Math.min(nextStreak * 5, 50) };
  }
  return { nextStreak: Math.max(1, currentStreak), pointsAdded: 10 };
}

export function evaluateTelepathyAnswers(
  playerIds: string[],
  answers: Record<string, number>,
): { revealed: boolean; matched: boolean; bonusPoints: number } {
  if (playerIds.length === 0) {
    return { revealed: false, matched: false, bonusPoints: 0 };
  }
  const allAnswered = playerIds.every((id) => typeof answers[id] === 'number');
  if (!allAnswered) {
    return { revealed: false, matched: false, bonusPoints: 0 };
  }
  if (playerIds.length === 1) {
    return { revealed: true, matched: true, bonusPoints: 40 };
  }
  const first = answers[playerIds[0]];
  const matched = playerIds.every((id) => answers[id] === first);
  return {
    revealed: true,
    matched,
    bonusPoints: matched ? 120 : 50,
  };
}

export function findReachedGate(
  x: number,
  z: number,
  completedIds: string[] | Set<string>,
  gates: GateDefinition[] = LANTERN_GATES,
): GateDefinition | null {
  const done = completedIds instanceof Set ? completedIds : new Set(completedIds);
  for (const gate of gates) {
    if (done.has(gate.id)) continue;
    const dx = x - gate.x;
    const dz = z - gate.z;
    if (dx * dx + dz * dz <= gate.radius * gate.radius) {
      return gate;
    }
  }
  return null;
}

export function resolveBoatStep(
  state: { x: number; z: number; heading: number; speed: number; angularVel: number },
  input: { forward: number; turn: number; boost?: boolean },
  dt: number,
): { x: number; z: number; heading: number; speed: number; angularVel: number } {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const thrust = input.boost ? 22.5 : 13.5;
  const turnAccel = input.boost ? 2.65 : 2.1;

  let speed = state.speed + input.forward * thrust * clampedDt;
  let angularVel = state.angularVel + input.turn * turnAccel * clampedDt;

  const linearDragFactor = Math.pow(WATER_DRAG, clampedDt * 60 * 0.14);
  const angularDragFactor = Math.pow(ANGULAR_DRAG, clampedDt * 60 * 0.16);
  speed *= linearDragFactor;
  angularVel *= angularDragFactor;

  if (speed > MAX_BOAT_SPEED) speed = MAX_BOAT_SPEED;
  if (speed < -MAX_BOAT_SPEED * 0.45) speed = -MAX_BOAT_SPEED * 0.45;
  if (Math.abs(speed) < 0.01 && input.forward === 0) speed = 0;

  const heading = state.heading + angularVel * clampedDt;
  // Boat faces -Z at heading = 0
  let x = state.x - Math.sin(heading) * speed * clampedDt;
  let z = state.z - Math.cos(heading) * speed * clampedDt;

  // Soft collision response against archipelago islands & bridge piers
  for (const col of ISLAND_COLLIDERS) {
    const dx = x - col.x;
    const dz = z - col.z;
    const distSq = dx * dx + dz * dz;
    const minDist = col.radius + BOAT_RADIUS;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq) || 0.001;
      const nx = dx / dist;
      const nz = dz / dist;
      x = col.x + nx * minDist;
      z = col.z + nz * minDist;
      speed *= 0.45;
    }
  }

  // Keep inside vast outer sanctuary sea boundary
  const maxR = WORLD_RADIUS - BOAT_RADIUS - 4;
  const rSq = x * x + z * z;
  if (rSq > maxR * maxR) {
    const r = Math.sqrt(rSq);
    x = (x / r) * maxR;
    z = (z / r) * maxR;
    speed *= 0.5;
  }

  return { x, z, heading, speed, angularVel };
}

export interface CheckInSpot {
  id: string;
  name: string;
  regionId: string;
  regionName: string;
  x: number;
  z: number;
  radius: number;
  points: number;
  caption: string;
  kind:
    | 'willow_arch'
    | 'lotus_altar'
    | 'bell_island'
    | 'wisteria_tunnel'
    | 'bamboo_teahouse'
    | 'star_pier'
    | 'windmill_isle'
    | 'heart_reef'
    | 'swan_fountain'
    | 'rainbow_cliff';
}

export const CHECKIN_SPOTS: CheckInSpot[] = [
  {
    id: 'ci-willow-arch',
    name: 'Vòm Liễu Soi Bóng',
    regionId: 'bridge',
    regionName: 'Cầu Vòm Đá',
    x: -30,
    z: -16,
    radius: 17,
    points: 110,
    caption: 'Cổng trăng tre phủ đầy liễu rủ và đèn đom đóm lấp lánh.',
    kind: 'willow_arch',
  },
  {
    id: 'ci-lotus-altar',
    name: 'Đài Sen Nước Lặng',
    regionId: 'bridge',
    regionName: 'Cầu Vòm Đá',
    x: 20,
    z: -56,
    radius: 17,
    points: 120,
    caption: 'Bệ đá bát giác giữa hồ hoa sen hồng rực ánh chiều.',
    kind: 'lotus_altar',
  },
  {
    id: 'ci-bell-island',
    name: 'Đảo Chuông Gió',
    regionId: 'sakura',
    regionName: 'Vịnh Hoa Đào',
    x: -60,
    z: 42,
    radius: 18,
    points: 125,
    caption: 'Mái đình gỗ treo chuông đồng ngân nhẹ mỗi làn gió qua.',
    kind: 'bell_island',
  },
  {
    id: 'ci-wisteria-tunnel',
    name: 'Hầm Hoa Tử Đằng',
    regionId: 'sakura',
    regionName: 'Vịnh Hoa Đào',
    x: -102,
    z: 10,
    radius: 18,
    points: 135,
    caption: 'Giàn hoa tím rủ xuống mặt nước tạo lối đi mộng mơ.',
    kind: 'wisteria_tunnel',
  },
  {
    id: 'ci-bamboo-teahouse',
    name: 'Trà Thất Rừng Trúc',
    regionId: 'shrine',
    regionName: 'Đền Cổ Giữa Hồ',
    x: 68,
    z: -68,
    radius: 18,
    points: 130,
    caption: 'Quán trà gỗ ấm ánh đèn giấy shoji giữa rặng trúc xanh.',
    kind: 'bamboo_teahouse',
  },
  {
    id: 'ci-star-pier',
    name: 'Cầu Gỗ Ngắm Sao',
    regionId: 'shrine',
    regionName: 'Đền Cổ Giữa Hồ',
    x: -10,
    z: -86,
    radius: 17,
    points: 125,
    caption: 'Cây cầu gỗ vươn thẳng về phía bắc cùng kính thiên văn đồng.',
    kind: 'star_pier',
  },
  {
    id: 'ci-windmill-isle',
    name: 'Cối Xay Gió Hoàng Hôn',
    regionId: 'lighthouse',
    regionName: 'Mũi Hải Đăng',
    x: 84,
    z: -20,
    radius: 18,
    points: 140,
    caption: 'Cối xay gió cổ quay chậm giữa vùng vịnh vàng rực.',
    kind: 'windmill_isle',
  },
  {
    id: 'ci-heart-reef',
    name: 'Vịnh Đá Trái Tim',
    regionId: 'lighthouse',
    regionName: 'Mũi Hải Đăng',
    x: 44,
    z: 50,
    radius: 18,
    points: 150,
    caption: 'Cặp đá đôi ôm trọn mặt hồ hồng rải đầy cánh hoa.',
    kind: 'heart_reef',
  },
  {
    id: 'ci-swan-fountain',
    name: 'Hồ Thiên Nga Trắng',
    regionId: 'moon',
    regionName: 'Đảo Trăng Khuyết',
    x: -50,
    z: 92,
    radius: 18,
    points: 135,
    caption: 'Đình cẩm thạch trắng phản chiếu vòng nến nổi lung linh.',
    kind: 'swan_fountain',
  },
  {
    id: 'ci-rainbow-cliff',
    name: 'Vách Đá Cầu Vồng',
    regionId: 'moon',
    regionName: 'Đảo Trăng Khuyết',
    x: 24,
    z: 148,
    radius: 20,
    points: 160,
    caption: 'Vòm đá lớn phía nam nâng đỡ cầu vồng sương mờ hoàng hôn.',
    kind: 'rainbow_cliff',
  },
];

export const QUICK_CHAT_PHRASES: string[] = [
  'Hoàng hôn hôm nay đẹp quá!',
  'Thương bạn nhiều lắm',
  'Lại đây ngồi sát bên mình nhé',
  'Chụp chung một tấm Polaroid nha',
  'Cùng thả đèn ước nguyện đi!',
  'Câu cá xong rồi pha trà sen nhé',
];

export function sanitizeChatMessage(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 160);
}

export function findNearbyCheckIn(
  x: number,
  z: number,
  spots: CheckInSpot[] = CHECKIN_SPOTS,
): { spot: CheckInSpot; distance: number } | null {
  let closest: CheckInSpot | null = null;
  let bestDist = Infinity;
  for (const s of spots) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d <= s.radius && d < bestDist) {
      bestDist = d;
      closest = s;
    }
  }
  return closest ? { spot: closest, distance: bestDist } : null;
}

export interface FishSpeciesDef {
  id: string;
  name: string;
  rarity: FishRarity;
  minKg: number;
  maxKg: number;
  points: number;
  preferredRegions: string[];
  colorHex: string;
  quote: string;
}

export const FISH_SPECIES: FishSpeciesDef[] = [
  {
    id: 'fish-silver-lantern',
    name: 'Cá Đèn Lồng Bạc',
    rarity: 'common',
    minKg: 0.4,
    maxKg: 1.4,
    points: 45,
    preferredRegions: ['bridge', 'moon'],
    colorHex: '#cfd9e6',
    quote: 'Vảy bạc lấp lánh như ánh đèn soi mặt nước đêm.',
  },
  {
    id: 'fish-sunset-koi',
    name: 'Cá Chép Koi Hoàng Hôn',
    rarity: 'common',
    minKg: 0.9,
    maxKg: 2.6,
    points: 55,
    preferredRegions: ['bridge', 'lighthouse'],
    colorHex: '#f09f63',
    quote: 'Mang trọn sắc nắng cam vàng cuối chiều trên đôi vây.',
  },
  {
    id: 'fish-cloud-guppy',
    name: 'Cá Mây Hồng Sớm Mai',
    rarity: 'common',
    minKg: 0.25,
    maxKg: 0.85,
    points: 40,
    preferredRegions: ['sakura', 'bridge'],
    colorHex: '#f5c2c7',
    quote: 'Nhỏ nhắn dịu dàng như áng mây đào lướt ngang mặt hồ.',
  },
  {
    id: 'fish-amber-perch',
    name: 'Cá Hổ Phách Nắng Thu',
    rarity: 'common',
    minKg: 0.7,
    maxKg: 1.9,
    points: 50,
    preferredRegions: ['shrine', 'lighthouse'],
    colorHex: '#e3a857',
    quote: 'Ánh hổ phách ấm áp như tách trà nóng buổi chiều thu.',
  },
  {
    id: 'fish-sakura-carp',
    name: 'Cá Chép Hoa Đào',
    rarity: 'rare',
    minKg: 1.1,
    maxKg: 2.9,
    points: 85,
    preferredRegions: ['sakura'],
    colorHex: '#f2a5b8',
    quote: 'Chỉ ngoi lên mặt hồ khi cánh hoa anh đào khẽ rơi.',
  },
  {
    id: 'fish-maple-bream',
    name: 'Cá Tráp Lá Đỏ',
    rarity: 'rare',
    minKg: 1.4,
    maxKg: 3.4,
    points: 95,
    preferredRegions: ['shrine'],
    colorHex: '#d9694f',
    quote: 'Bơi quanh chân cổng đỏ như chiếc lá thu lạc sóng.',
  },
  {
    id: 'fish-crescent-moon',
    name: 'Cá Trăng Khuyết',
    rarity: 'rare',
    minKg: 1.6,
    maxKg: 3.8,
    points: 110,
    preferredRegions: ['moon'],
    colorHex: '#8fbfe0',
    quote: 'Đuôi cong tựa vầng trăng non trôi giữa vịnh lặng.',
  },
  {
    id: 'fish-wisteria-butterfly',
    name: 'Cá Bướm Tử Đằng',
    rarity: 'rare',
    minKg: 0.8,
    maxKg: 2.1,
    points: 105,
    preferredRegions: ['sakura', 'moon'],
    colorHex: '#b89ce6',
    quote: 'Đôi vây tím biếc phất phơ như dải hoa dưới giàn gỗ.',
  },
  {
    id: 'fish-moon-firefly',
    name: 'Cá Đom Đóm Ánh Trăng',
    rarity: 'rare',
    minKg: 0.6,
    maxKg: 1.5,
    points: 100,
    preferredRegions: ['bridge', 'moon'],
    colorHex: '#f8e69d',
    quote: 'Thân tỏa đốm sáng vàng dịu như đàn đom đóm đêm hè.',
  },
  {
    id: 'fish-rose-quartz',
    name: 'Cá Hồng Ngọc Tơ Duyên',
    rarity: 'epic',
    minKg: 1.8,
    maxKg: 3.9,
    points: 145,
    preferredRegions: ['lighthouse', 'sakura'],
    colorHex: '#f08aa3',
    quote: 'Tương truyền người câu được sẽ luôn gặp đúng người thương.',
  },
  {
    id: 'fish-jade-lotus',
    name: 'Cá Liên Hoa Ngọc Bích',
    rarity: 'epic',
    minKg: 2.0,
    maxKg: 4.2,
    points: 155,
    preferredRegions: ['bridge', 'shrine'],
    colorHex: '#68c4a8',
    quote: 'Làn vảy xanh ngọc phảng phất hương sen sớm tinh khôi.',
  },
  {
    id: 'fish-milkyway-tetra',
    name: 'Cá Ngân Hà Sao Băng',
    rarity: 'epic',
    minKg: 1.5,
    maxKg: 3.3,
    points: 165,
    preferredRegions: ['moon', 'shrine'],
    colorHex: '#95b2f5',
    quote: 'Dọc sống lưng ánh lên dải bụi sao lấp lánh không tắt.',
  },
  {
    id: 'fish-golden-dragon',
    name: 'Cá Rồng Vàng Hoàng Kim',
    rarity: 'legendary',
    minKg: 3.2,
    maxKg: 6.4,
    points: 200,
    preferredRegions: ['shrine', 'lighthouse'],
    colorHex: '#f3cb6c',
    quote: 'Truyền thuyết kể rằng ai câu được sẽ mãi bình an bên nhau.',
  },
  {
    id: 'fish-twin-harmony',
    name: 'Cá Song Ngư Vĩnh Cửu',
    rarity: 'legendary',
    minKg: 2.8,
    maxKg: 5.8,
    points: 230,
    preferredRegions: ['moon', 'sakura', 'bridge'],
    colorHex: '#f7b2a6',
    quote: 'Hai bóng dáng hồng ngọc không bao giờ rời nhau trên sóng nước.',
  },
];

export interface CoupleActivityDef {
  id: CoupleActivityKind;
  title: string;
  subtitle: string;
  points: number;
}

export const COUPLE_ACTIVITIES: CoupleActivityDef[] = [
  {
    id: 'hold_hands',
    title: 'Nắm tay tựa vai',
    subtitle: 'Ngồi sát lại bên nhau dưới ánh đèn ấm áp đầu thuyền.',
    points: 50,
  },
  {
    id: 'tea_toast',
    title: 'Pha trà sen đôi',
    subtitle: 'Bày ấm trà nóng và nâng chén cùng nhau giữa mặt hồ.',
    points: 60,
  },
  {
    id: 'polaroid',
    title: 'Chụp ảnh kỷ niệm',
    subtitle: 'Lưu ngay khung cảnh hiện tại thành tấm bưu thiếp Polaroid.',
    points: 45,
  },
  {
    id: 'stargaze',
    title: 'Ngắm sao băng',
    subtitle: 'Đón cơn mưa sao băng vắt ngang chân trời hoàng hôn.',
    points: 70,
  },
  {
    id: 'slow_dance',
    title: 'Đung đưa theo nhạc',
    subtitle: 'Để con thuyền khẽ lắc lư theo giai điệu piano lãng mạn.',
    points: 55,
  },
];

export const FPS_OPTIONS: TargetFps[] = [45, 60, 120];

export function clampTargetFps(raw: unknown): TargetFps {
  const num = Number(raw);
  if (num === 45) return 45;
  if (num === 120) return 120;
  return 60;
}

export function nextTargetFps(current: TargetFps): TargetFps {
  if (current === 45) return 60;
  if (current === 60) return 120;
  return 45;
}

export function rollCatchFish(
  regionId: string,
  rand: () => number = Math.random,
): {
  species: FishSpeciesDef;
  weightKg: number;
} {
  const r = rand();
  const desiredRarity: FishSpeciesDef['rarity'] =
    r > 0.9 ? 'legendary' : r > 0.72 ? 'epic' : r > 0.4 ? 'rare' : 'common';

  const regionalMatches = FISH_SPECIES.filter(
    (f) => f.rarity === desiredRarity && f.preferredRegions.includes(regionId),
  );
  const pool =
    regionalMatches.length > 0
      ? regionalMatches
      : FISH_SPECIES.filter((f) => f.rarity === desiredRarity);

  const pickIdx = Math.floor(rand() * pool.length) % pool.length;
  const species = pool[pickIdx] || FISH_SPECIES[0];
  const rawWeight = species.minKg + rand() * (species.maxKg - species.minKg);
  const weightKg = Math.round(rawWeight * 100) / 100;
  return { species, weightKg };
}
