import type {
  AvatarAccessory,
  AvatarCustomization,
  AvatarHairStyle,
  AvatarOutfitStyle,
  CoupleActivityKind,
  CreatureBondState,
  CreatureHabitat,
  FishRarity,
  JoystickSettings,
  NpcState,
  RomanticTripId,
  SeasonId,
  SmartContextAction,
  TargetFps,
  TimeMoodId,
  TraversalMode,
} from './protocol';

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
export const MAX_BOAT_SPEED = 6.8;
export const WATER_DRAG = 0.945;
export const ANGULAR_DRAG = 0.885;
export const SYNC_WINDOW_MS = 1400;

export const MOOD_ORDER: TimeMoodId[] = ['sunset', 'twilight', 'night'];

export const MOOD_PRESETS: Record<TimeMoodId, MoodPreset> = {
  sunset: {
    id: 'sunset',
    label: 'Hoàng hôn vàng',
    nextId: 'twilight',
    sunElevation: 0.13,
    sunAzimuth: 0.24,
    sunColor: '#ffd48a',
    sunIntensity: 3.1,
    hemiSky: '#b2a1cf',
    hemiGround: '#54736f',
    hemiIntensity: 0.88,
    fogColor: '#deb9c8',
    fogDensity: 0.0029,
    skyTop: '#5ebfb5',
    skyMid: '#bda4d9',
    skyHorizon: '#f5b8c8',
    waterDeep: '#3aa39a',
    waterShallow: '#79dbd0',
    lanternGlow: 1.85,
    starVisibility: 0.0,
    exposure: 1.06,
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
  const thrust = input.boost ? 9.2 : 5.4;
  const turnAccel = input.boost ? 1.4 : 1.05;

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
  const fwdX = -Math.sin(heading);
  const fwdZ = -Math.cos(heading);
  let vx = fwdX * speed;
  let vz = fwdZ * speed;

  let x = state.x;
  let z = state.z;

  // Sub-stepped smooth collision sliding with tangential velocity projection (zero backward snap-back)
  const subSteps = 2;
  const subDt = clampedDt / subSteps;
  for (let step = 0; step < subSteps; step++) {
    x += vx * subDt;
    z += vz * subDt;

    for (let iter = 0; iter < 3; iter++) {
      for (let c = 0; c < ISLAND_COLLIDERS.length; c++) {
        const col = ISLAND_COLLIDERS[c];
        const dx = x - col.x;
        const dz = z - col.z;
        const minDist = col.radius + BOAT_RADIUS;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          const nx = dx / dist;
          const nz = dz / dist;
          const penetration = minDist - dist;
          // Push softly along outward normal without overshooting backward
          x += nx * penetration;
          z += nz * penetration;

          // Project velocity onto tangent if moving inward toward the collider
          const vn = vx * nx + vz * nz;
          if (vn < 0) {
            vx = (vx - vn * nx) * 0.92;
            vz = (vz - vn * nz) * 0.92;
          }
        }
      }
    }
  }

  // Re-project scalar forward speed cleanly onto current heading without abrupt sign flips
  const projectedSpeed = vx * fwdX + vz * fwdZ;
  if (Math.abs(speed) > 0.001) {
    speed = Math.abs(projectedSpeed) < Math.abs(speed) ? projectedSpeed : speed;
  }

  // Keep inside vast outer sanctuary sea boundary smoothly
  const maxR = WORLD_RADIUS - BOAT_RADIUS - 4;
  const rSq = x * x + z * z;
  if (rSq > maxR * maxR) {
    const r = Math.sqrt(rSq);
    x = (x / r) * maxR;
    z = (z / r) * maxR;
    const rn = (vx * x + vz * z) / (r || 1);
    if (rn > 0) {
      speed *= 0.65;
    }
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
    | 'rainbow_cliff'
    | 'rose_gazebo'
    | 'lantern_bridge'
    | 'cherry_swing'
    | 'firefly_cove'
    | 'wish_tree'
    | 'maple_pagoda'
    | 'sunset_pier'
    | 'crystal_grotto'
    | 'moon_swing'
    | 'music_pavilion'
    | 'floral_arch'
    | 'floating_stage'
    | 'love_lock_pier'
    | 'sakura_shrine'
    | 'crystal_fountain'
    | 'crescent_gazebo'
    | 'bamboo_bridge'
    | 'tea_pavilion'
    | 'harp_dock'
    | 'sky_observatory';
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
  {
    id: 'ci-rose-gazebo',
    name: 'Vọng Lầu Hoa Hồng',
    regionId: 'bridge',
    regionName: 'Cầu Vòm Đá',
    x: 34,
    z: 22,
    radius: 17,
    points: 120,
    caption: 'Lầu gỗ tròn phủ đầy hoa hồng leo phớt hồng và dải đèn lụa ấm.',
    kind: 'rose_gazebo',
  },
  {
    id: 'ci-lantern-bridge',
    name: 'Cầu Gỗ Đèn Lồng',
    regionId: 'bridge',
    regionName: 'Cầu Vòm Đá',
    x: -24,
    z: 36,
    radius: 17,
    points: 125,
    caption: 'Cây cầu gỗ cong giăng hai hàng đèn lồng giấy soi bóng giữa bãi sen.',
    kind: 'lantern_bridge',
  },
  {
    id: 'ci-cherry-swing',
    name: 'Xích Đu Tán Anh Đào',
    regionId: 'sakura',
    regionName: 'Vịnh Hoa Đào',
    x: -90,
    z: -18,
    radius: 18,
    points: 135,
    caption: 'Cây anh đào cổ thụ treo chiếc xích đu gỗ đôi lơ lửng trên mặt nước.',
    kind: 'cherry_swing',
  },
  {
    id: 'ci-firefly-cove',
    name: 'Vịnh Đom Đóm Mùa Hạ',
    regionId: 'sakura',
    regionName: 'Vịnh Hoa Đào',
    x: -136,
    z: 46,
    radius: 19,
    points: 145,
    caption: 'Vòng đá rêu phát sáng êm dịu giữa đàn đom đóm vàng và rặng lau.',
    kind: 'firefly_cove',
  },
  {
    id: 'ci-wish-tree',
    name: 'Cây Ước Nguyện Chỉ Đỏ',
    regionId: 'shrine',
    regionName: 'Đền Cổ Giữa Hồ',
    x: -36,
    z: -146,
    radius: 18,
    points: 150,
    caption: 'Cây thiêng cổ thụ treo trăm dải lụa đỏ và thẻ gỗ cầu duyên trước gió.',
    kind: 'wish_tree',
  },
  {
    id: 'ci-maple-pagoda',
    name: 'Bảo Tháp Lá Phong',
    regionId: 'shrine',
    regionName: 'Đền Cổ Giữa Hồ',
    x: 42,
    z: -138,
    radius: 18,
    points: 155,
    caption: 'Ngôi tháp gỗ ba tầng cổ kính ẩn mình giữa rừng phong đỏ rực chiều thu.',
    kind: 'maple_pagoda',
  },
  {
    id: 'ci-sunset-pier',
    name: 'Bến Đợi Hoàng Hôn',
    regionId: 'lighthouse',
    regionName: 'Mũi Hải Đăng',
    x: 138,
    z: -14,
    radius: 18,
    points: 145,
    caption: 'Sàn gỗ vươn thẳng ra chân trời đông với cặp ghế tựa hướng nắng vàng.',
    kind: 'sunset_pier',
  },
  {
    id: 'ci-crystal-grotto',
    name: 'Hang Pha Lê Thủy Tinh',
    regionId: 'lighthouse',
    regionName: 'Mũi Hải Đăng',
    x: 126,
    z: 68,
    radius: 19,
    points: 165,
    caption: 'Mái vòm thạch anh hồng-ngọc phản chiếu ánh nắng lung linh xuống đáy hồ.',
    kind: 'crystal_grotto',
  },
  {
    id: 'ci-moon-swing',
    name: 'Vầng Trăng Trên Sóng',
    regionId: 'moon',
    regionName: 'Đảo Trăng Khuyết',
    x: -92,
    z: 126,
    radius: 19,
    points: 155,
    caption: 'Vầng trăng khuyết tỏa ánh vàng kem dịu dàng ngay trên mặt nước tĩnh lặng.',
    kind: 'moon_swing',
  },
  {
    id: 'ci-music-pavilion',
    name: 'Đình Đàn Tranh Giữa Hồ',
    regionId: 'moon',
    regionName: 'Đảo Trăng Khuyết',
    x: -6,
    z: 136,
    radius: 18,
    points: 160,
    caption: 'Đình gỗ nổi đặt chiếc đàn hạc vàng cùng vòng hoa đăng tỏa hương sen.',
    kind: 'music_pavilion',
  },
  {
    id: 'ci-peach-blossom-dock',
    name: 'Bến Hoa Đào Cổ Độ',
    regionId: 'bridge',
    regionName: 'Cầu Vòm Đá',
    x: -4,
    z: -36,
    radius: 16,
    points: 115,
    caption: 'Cổng vòm kết hoa hồng phớt soi bóng ngay sau nhịp Cầu Vòm Đá.',
    kind: 'floral_arch',
  },
  {
    id: 'ci-floating-candle-circle',
    name: 'Sân Khấu Nến Nổi',
    regionId: 'bridge',
    regionName: 'Cầu Vòm Đá',
    x: 16,
    z: 42,
    radius: 17,
    points: 120,
    caption: 'Sân khấu gỗ nổi hình bát giác thắp vòng nến vàng dịu giữa vịnh.',
    kind: 'floating_stage',
  },
  {
    id: 'ci-lovers-arch-south',
    name: 'Cầu Khóa Tình Yêu',
    regionId: 'bridge',
    regionName: 'Cầu Vòm Đá',
    x: -14,
    z: 58,
    radius: 17,
    points: 130,
    caption: 'Cầu gỗ ngắn treo hàng trăm chiếc khóa tim đồng ánh hoàng hôn.',
    kind: 'love_lock_pier',
  },
  {
    id: 'ci-sunset-swing-east',
    name: 'Cổng Hoa Nắng Chiều',
    regionId: 'bridge',
    regionName: 'Cầu Vòm Đá',
    x: 56,
    z: 8,
    radius: 17,
    points: 125,
    caption: 'Vòm hoa vàng cam đón ánh nắng xiên rực rỡ phía đông vịnh.',
    kind: 'floral_arch',
  },
  {
    id: 'ci-emerald-lotus-pond',
    name: 'Đài Pha Lê Ngọc Bích',
    regionId: 'bridge',
    regionName: 'Cầu Vòm Đá',
    x: -42,
    z: -74,
    radius: 17,
    points: 135,
    caption: 'Đài phun sương pha lê phản chiếu bảy sắc cầu vồng trên mặt hồ.',
    kind: 'crystal_fountain',
  },
  {
    id: 'ci-cloud-mirror-stage',
    name: 'Trà Đình Gương Mây',
    regionId: 'bridge',
    regionName: 'Cầu Vòm Đá',
    x: 42,
    z: -70,
    radius: 17,
    points: 130,
    caption: 'Gian trà gỗ mái cong hướng về rừng phong đỏ rực chiều tà.',
    kind: 'tea_pavilion',
  },
  {
    id: 'ci-sakura-rain-bridge',
    name: 'Cầu Trúc Mưa Hoa Đào',
    regionId: 'sakura',
    regionName: 'Vịnh Hoa Đào',
    x: -128,
    z: -68,
    radius: 18,
    points: 140,
    caption: 'Nhịp cầu trúc thanh mảnh vắt qua dòng cánh hoa anh đào trôi nhẹ.',
    kind: 'bamboo_bridge',
  },
  {
    id: 'ci-pink-petal-altar',
    name: 'Đền Nhỏ Anh Đào',
    regionId: 'sakura',
    regionName: 'Vịnh Hoa Đào',
    x: -148,
    z: -10,
    radius: 18,
    points: 150,
    caption: 'Cổng đền sơn hồng phấn nép dưới tán hoa anh đào bung nở rực rỡ.',
    kind: 'sakura_shrine',
  },
  {
    id: 'ci-willow-whisper-pier',
    name: 'Bến Đàn Hạc Vịnh Tây',
    regionId: 'sakura',
    regionName: 'Vịnh Hoa Đào',
    x: -94,
    z: 42,
    radius: 18,
    points: 135,
    caption: 'Bến gỗ nhỏ đặt cây đàn hạc cổ ngân vang theo từng gợn sóng.',
    kind: 'harp_dock',
  },
  {
    id: 'ci-butterfly-garden',
    name: 'Vọng Lầu Cánh Bướm',
    regionId: 'sakura',
    regionName: 'Vịnh Hoa Đào',
    x: -140,
    z: -106,
    radius: 19,
    points: 155,
    caption: 'Lầu trăng khuyết giữa rặng đào nơi từng đàn bướm trắng bay lượn.',
    kind: 'crescent_gazebo',
  },
  {
    id: 'ci-sakura-lantern-isle',
    name: 'Vòm Hoa Tím Hoàng Hôn',
    regionId: 'sakura',
    regionName: 'Vịnh Hoa Đào',
    x: -166,
    z: 22,
    radius: 19,
    points: 160,
    caption: 'Cổng vòm phủ đầy hoa tím dịu hòa ánh chiều tà tận cực tây hồ.',
    kind: 'floral_arch',
  },
  {
    id: 'ci-pastel-lock-pier',
    name: 'Cầu Khóa Duyên Hồng',
    regionId: 'sakura',
    regionName: 'Vịnh Hoa Đào',
    x: -74,
    z: -92,
    radius: 18,
    points: 140,
    caption: 'Bến gỗ buộc dây chỉ đỏ nối giữa hai hàng đèn hoa đào lung linh.',
    kind: 'love_lock_pier',
  },
  {
    id: 'ci-torii-bell-court',
    name: 'Sân Chuông Đền Cổ',
    regionId: 'shrine',
    regionName: 'Đền Cổ Giữa Hồ',
    x: 0,
    z: -126,
    radius: 17,
    points: 145,
    caption: 'Khoảng nước tĩnh trước Cổng Đỏ với sân nổi treo đèn gỗ cổ kính.',
    kind: 'floating_stage',
  },
  {
    id: 'ci-crimson-maple-bridge',
    name: 'Cầu Trúc Rừng Phong',
    regionId: 'shrine',
    regionName: 'Đền Cổ Giữa Hồ',
    x: -86,
    z: -138,
    radius: 18,
    points: 150,
    caption: 'Cây cầu trúc uốn lượn dưới lá phong đỏ thẫm rụng đầy mặt nước.',
    kind: 'bamboo_bridge',
  },
  {
    id: 'ci-jade-pine-shrine',
    name: 'Miếu Rừng Thông Ngọc',
    regionId: 'shrine',
    regionName: 'Đền Cổ Giữa Hồ',
    x: 86,
    z: -142,
    radius: 18,
    points: 155,
    caption: 'Gian miếu gỗ thanh tịnh bên tán thông xanh ngắt gió bắc.',
    kind: 'sakura_shrine',
  },
  {
    id: 'ci-amber-tea-pavilion',
    name: 'Trà Quán Hổ Phách',
    regionId: 'shrine',
    regionName: 'Đền Cổ Giữa Hồ',
    x: 24,
    z: -100,
    radius: 17,
    points: 135,
    caption: 'Quán trà bên mặt hồ lặng nơi khói hương trầm quyện ánh chiều.',
    kind: 'tea_pavilion',
  },
  {
    id: 'ci-heaven-mirror-dock',
    name: 'Đài Thiên Văn Đền Bắc',
    regionId: 'shrine',
    regionName: 'Đền Cổ Giữa Hồ',
    x: 0,
    z: -190,
    radius: 19,
    points: 175,
    caption: 'Đài ngắm sao bằng đồng đặt phía sau đảo Đền Cổ nhìn trọn dải ngân hà.',
    kind: 'sky_observatory',
  },
  {
    id: 'ci-ancient-gong-terrace',
    name: 'Đài Suối Ngọc Cổ Tự',
    regionId: 'shrine',
    regionName: 'Đền Cổ Giữa Hồ',
    x: -34,
    z: -180,
    radius: 18,
    points: 165,
    caption: 'Đài đá cổ phản chiếu ánh sáng vàng rực từ chuỗi đèn lồng treo cao.',
    kind: 'crystal_fountain',
  },
  {
    id: 'ci-horizon-compass-pier',
    name: 'Đài Vọng Hải Đăng Đông',
    regionId: 'lighthouse',
    regionName: 'Mũi Hải Đăng',
    x: 166,
    z: 20,
    radius: 19,
    points: 165,
    caption: 'Kính thiên văn đồng hướng thẳng ra đường chân trời phía đông lộng gió.',
    kind: 'sky_observatory',
  },
  {
    id: 'ci-amber-sail-beacon',
    name: 'Lầu Trăng Cánh Buồm',
    regionId: 'lighthouse',
    regionName: 'Mũi Hải Đăng',
    x: 156,
    z: -48,
    radius: 18,
    points: 155,
    caption: 'Mái lầu cong tựa vầng trăng non rực sáng bên mũi đá bắc.',
    kind: 'crescent_gazebo',
  },
  {
    id: 'ci-sea-breeze-harp',
    name: 'Bến Đàn Gió Biển',
    regionId: 'lighthouse',
    regionName: 'Mũi Hải Đăng',
    x: 92,
    z: 46,
    radius: 18,
    points: 145,
    caption: 'Cây đàn hạc đồng đón từng cơn gió chiều từ đại dương thổi vào.',
    kind: 'harp_dock',
  },
  {
    id: 'ci-coral-heart-lagoon',
    name: 'Đài San Hô Hồng Ngọc',
    regionId: 'lighthouse',
    regionName: 'Mũi Hải Đăng',
    x: 154,
    z: 94,
    radius: 19,
    points: 170,
    caption: 'Đài pha lê hồng ánh lên muôn tia sáng lung linh trên mặt vịnh nam đông.',
    kind: 'crystal_fountain',
  },
  {
    id: 'ci-east-starlight-arch',
    name: 'Cầu Khóa Ánh Sao',
    regionId: 'lighthouse',
    regionName: 'Mũi Hải Đăng',
    x: 82,
    z: -74,
    radius: 18,
    points: 145,
    caption: 'Nhịp cầu gỗ đôi treo đầy chuông gió và khóa hẹn ước.',
    kind: 'love_lock_pier',
  },
  {
    id: 'ci-dawn-pearl-grotto',
    name: 'Trà Đình Ngọc Trai',
    regionId: 'lighthouse',
    regionName: 'Mũi Hải Đăng',
    x: 156,
    z: -96,
    radius: 19,
    points: 175,
    caption: 'Gian trà gỗ ấm áp ẩn giữa vùng vịnh xa cực đông bắc.',
    kind: 'tea_pavilion',
  },
  {
    id: 'ci-crescent-harp-dock',
    name: 'Bến Đàn Trăng Khuyết',
    regionId: 'moon',
    regionName: 'Đảo Trăng Khuyết',
    x: -44,
    z: 128,
    radius: 18,
    points: 150,
    caption: 'Bến gỗ soi bóng trăng nơi tiếng đàn tranh vang vọng mặt nước.',
    kind: 'harp_dock',
  },
  {
    id: 'ci-silver-mist-terrace',
    name: 'Sân Nổi Sương Bạc',
    regionId: 'moon',
    regionName: 'Đảo Trăng Khuyết',
    x: 34,
    z: 108,
    radius: 18,
    points: 145,
    caption: 'Sân gỗ giữa làn sương thác đổ dịu mát và hàng đèn lồng ấm.',
    kind: 'floating_stage',
  },
  {
    id: 'ci-south-lovers-bridge',
    name: 'Cầu Trúc Chân Trời Nam',
    regionId: 'moon',
    regionName: 'Đảo Trăng Khuyết',
    x: 14,
    z: 184,
    radius: 19,
    points: 180,
    caption: 'Cây cầu trúc yên ả cuối chân trời nam soi bóng ngàn sao.',
    kind: 'bamboo_bridge',
  },
  {
    id: 'ci-lotus-moon-stage',
    name: 'Lầu Ánh Trăng Hoa Sen',
    regionId: 'moon',
    regionName: 'Đảo Trăng Khuyết',
    x: -66,
    z: 166,
    radius: 19,
    points: 165,
    caption: 'Mái lầu trắng thanh thoát phản chiếu ánh trăng kem và đóa sen hồng.',
    kind: 'crescent_gazebo',
  },
  {
    id: 'ci-dream-bell-gazebo',
    name: 'Đền Chuông Đảo Tây Nam',
    regionId: 'moon',
    regionName: 'Đảo Trăng Khuyết',
    x: -116,
    z: 94,
    radius: 18,
    points: 160,
    caption: 'Cổng đỏ nhỏ giữa rặng liễu rủ với tiếng chuông đồng ngân xa.',
    kind: 'sakura_shrine',
  },
  {
    id: 'ci-southern-aurora-arch',
    name: 'Đài Sao Băng Phương Nam',
    regionId: 'moon',
    regionName: 'Đảo Trăng Khuyết',
    x: 100,
    z: 146,
    radius: 19,
    points: 175,
    caption: 'Đài thiên văn bằng đồng ngắm sao băng rơi ngang vịnh thác sương.',
    kind: 'sky_observatory',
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
  imageUrl: string;
  quote: string;
}

const IMG_SUNSET_KOI = '/src/assets/images/fish_sunset_koi_1798827052475.jpg';
const IMG_SAKURA_CARP = '/src/assets/images/fish_sakura_carp_1798827053238.jpg';
const IMG_SILVER_LANTERN = '/src/assets/images/fish_silver_lantern_1798827053762.jpg';
const IMG_JADE_LOTUS = '/src/assets/images/fish_jade_lotus_1798827054137.jpg';
const IMG_WISTERIA_BUTTERFLY = '/src/assets/images/fish_wisteria_butterfly_1798827054116.jpg';
const IMG_GOLDEN_DRAGON = '/src/assets/images/fish_golden_dragon_1798827054140.jpg';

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
    imageUrl: IMG_SILVER_LANTERN,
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
    imageUrl: IMG_SUNSET_KOI,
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
    imageUrl: IMG_SAKURA_CARP,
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
    imageUrl: IMG_SUNSET_KOI,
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
    imageUrl: IMG_SAKURA_CARP,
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
    imageUrl: IMG_SUNSET_KOI,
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
    imageUrl: IMG_SILVER_LANTERN,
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
    imageUrl: IMG_WISTERIA_BUTTERFLY,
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
    imageUrl: IMG_SILVER_LANTERN,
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
    imageUrl: IMG_SAKURA_CARP,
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
    imageUrl: IMG_JADE_LOTUS,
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
    imageUrl: IMG_WISTERIA_BUTTERFLY,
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
    imageUrl: IMG_GOLDEN_DRAGON,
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
    imageUrl: IMG_GOLDEN_DRAGON,
    quote: 'Hai bóng dáng hồng ngọc không bao giờ rời nhau trên sóng nước.',
  },
];

export interface BoatRecipeDef {
  id: string;
  name: string;
  description: string;
  aromaNote: string;
  points: number;
  usesFish: boolean;
}

export const BOAT_RECIPES: BoatRecipeDef[] = [
  {
    id: 'chao-ca-hoa-dang',
    name: 'Cháo Cá Hoa Đăng Ấm',
    description: 'Hạt gạo dẻo ninh cùng phi lê cá hồ, gừng thái sợi và hành lá thơm dịu.',
    aromaNote: 'Nồi cháo bốc khói nghi ngút trên bếp than hồng đầu mũi thuyền.',
    points: 85,
    usesFish: true,
  },
  {
    id: 'lau-sen-hoang-hon',
    name: 'Lẩu Cá Bông Sen Hoàng Hôn',
    description: 'Nước dùng thanh ngọt từ củ sen non, nấm rơm và lát cá tươi rói.',
    aromaNote: 'Hương sen quyện làn hơi ấm lan tỏa khắp mặt hồ chiều tà.',
    points: 110,
    usesFish: true,
  },
  {
    id: 'ca-nuong-sa-ot',
    name: 'Cá Nướng Than Hồng Sả Vàng',
    description: 'Cá tươi ướp sả băm và mật ong nướng vàng ươm trên vỉ bếp đồng.',
    aromaNote: 'Tiếng xèo xèo vui tai cùng mùi sả nướng ấm áp lòng người.',
    points: 95,
    usesFish: true,
  },
  {
    id: 'tra-gung-banh-ngot',
    name: 'Trà Gừng Mật Ong & Bánh Nếp',
    description: 'Ấm trà gừng nóng hổi pha cùng bánh nếp dẻo ngọt cho buổi tối se lạnh.',
    aromaNote: 'Vị ngọt dịu của gừng và mật ong sưởi ấm đôi bàn tay.',
    points: 75,
    usesFish: false,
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
    id: 'cook_meal',
    title: 'Nấu ăn trên thuyền',
    subtitle: 'Nhóm bếp than đồng nhỏ để cùng nấu bữa tối ấm áp trên hồ.',
    points: 85,
  },
  {
    id: 'nap_together',
    title: 'Ngả lưng nghỉ dưới mái rèm',
    subtitle: 'Nằm cạnh nhau trên nệm êm đuôi thuyền ngắm mây trôi và đèn trời.',
    points: 70,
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
  {
    id: 'play_music',
    title: 'Gảy đàn tì bà trên thuyền',
    subtitle: 'Khởi lên khúc tì bà du dương cùng dải nốt nhạc vàng tỏa sáng.',
    points: 65,
  },
  {
    id: 'scatter_petals',
    title: 'Rải cánh hoa hồng xuống nước',
    subtitle: 'Hàng chục cánh hoa hồng phớt xoay tròn trôi lấp lánh quanh mạn thuyền.',
    points: 60,
  },
  {
    id: 'light_fireworks',
    title: 'Bắn pháo hoa hoàng hôn',
    subtitle: 'Thắp sáng bầu trời vịnh bằng những chùm pháo hoa vàng hồng rực rỡ.',
    points: 90,
  },
  {
    id: 'ring_chime',
    title: 'Rung chuông nguyện ước',
    subtitle: 'Thỉnh tiếng chuông đồng ngân vang bình an khắp mặt hồ.',
    points: 55,
  },
  {
    id: 'feed_fish',
    title: 'Rải thức ăn gọi đàn cá',
    subtitle: 'Thả hạt vàng xuống nước để đàn cá koi rực rỡ bơi vây quanh thuyền.',
    points: 65,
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

// ============================================================================
// STAMINA, JOYSTICK CALIBRATION & MULTI-MODE TRAVERSAL PHYSICS
// ============================================================================

export const STAMINA_MAX = 100;
export const DEFAULT_JOYSTICK_SETTINGS: JoystickSettings = {
  sizePx: 124,
  opacity: 0.88,
  deadzone: 0.14,
};

export function clampJoystickSettings(raw: Partial<JoystickSettings>): JoystickSettings {
  return {
    sizePx: Math.max(96, Math.min(168, Number(raw.sizePx ?? DEFAULT_JOYSTICK_SETTINGS.sizePx))),
    opacity: Math.max(0.35, Math.min(1.0, Number(raw.opacity ?? DEFAULT_JOYSTICK_SETTINGS.opacity))),
    deadzone: Math.max(0.04, Math.min(0.32, Number(raw.deadzone ?? DEFAULT_JOYSTICK_SETTINGS.deadzone))),
  };
}

export function applyJoystickDeadzone(
  rawX: number,
  rawY: number,
  deadzone: number = DEFAULT_JOYSTICK_SETTINGS.deadzone,
): { x: number; y: number; magnitude: number } {
  const dz = Math.max(0.02, Math.min(0.4, deadzone));
  const rawMag = Math.hypot(rawX, rawY);
  if (rawMag <= dz || rawMag < 0.0001) {
    return { x: 0, y: 0, magnitude: 0 };
  }
  const clampedMag = Math.min(1, rawMag);
  const normalized = (clampedMag - dz) / (1 - dz);
  const curved = normalized * (0.45 + 0.55 * normalized);
  const scale = curved / rawMag;
  return {
    x: rawX * scale,
    y: rawY * scale,
    magnitude: curved,
  };
}

export function stepStamina(
  current: number,
  opts: {
    isSleeping: boolean;
    isSprinting: boolean;
    mode: TraversalMode;
    isMoving: boolean;
    dt: number;
  },
): { stamina: number; exhausted: boolean } {
  const dt = Math.min(Math.max(opts.dt, 0), 0.1);
  let delta = 0;
  if (opts.isSleeping) {
    delta = 18 * dt;
  } else if (opts.mode === 'dive') {
    delta = (opts.isSprinting ? -9.5 : -4.8) * dt;
  } else if (opts.mode === 'swim') {
    delta = opts.isSprinting ? -10.5 * dt : opts.isMoving ? -1.4 * dt : 3.2 * dt;
  } else if (opts.isSprinting && opts.isMoving) {
    delta = -9.0 * dt;
  } else {
    delta = (opts.isMoving ? 2.4 : 6.0) * dt;
  }
  const next = Math.max(0, Math.min(STAMINA_MAX, current + delta));
  return {
    stamina: Math.round(next * 100) / 100,
    exhausted: next < 6,
  };
}

/**
 * Deterministic bathymetry height (negative below y=0 water surface).
 * Shared identically between shader visuals, character diving floor, and QA camera safety.
 */
export function lakebedHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const baseDepth = -2.35 - Math.min(2.85, (r / 170) * 2.85);
  const sandWave = Math.sin(x * 0.09 + z * 0.06) * 0.16 + Math.cos(x * 0.05 - z * 0.11) * 0.13;

  let minShoreDist = 999;
  for (let i = 0; i < ISLAND_COLLIDERS.length; i++) {
    const col = ISLAND_COLLIDERS[i];
    const d = Math.hypot(x - col.x, z - col.z) - col.radius;
    if (d < minShoreDist) minShoreDist = d;
  }

  let shoreLift = 0;
  if (minShoreDist < 12) {
    const t = Math.max(0, Math.min(1, 1 - minShoreDist / 12));
    shoreLift = t * t * 1.65;
  }
  return Math.min(-0.68, Math.max(-5.25, baseDepth + sandWave + shoreLift));
}

/**
 * Walkable island & pier platform surface height at (x, z).
 * Returns positive elevation on islands/check-in platforms and drops below water outside shores.
 */
export function islandWalkHeightAt(x: number, z: number): number {
  let maxSurface = -1.6;

  // Gentle walkable beach & terrace around each island collider
  for (let i = 0; i < ISLAND_COLLIDERS.length; i++) {
    const col = ISLAND_COLLIDERS[i];
    const dist = Math.hypot(x - col.x, z - col.z);
    const beachRadius = col.radius + 3.2;
    if (dist < beachRadius) {
      const t = 1 - dist / beachRadius;
      // Gentle dome capping around 0.95..2.2m so islands feel navigable without sheer cliffs
      const peak = Math.min(2.2, 0.55 + col.height * 0.14);
      const h = -0.35 + Math.pow(t, 0.72) * (peak + 0.35);
      if (h > maxSurface) maxSurface = h;
    }
  }

  // Flat timber/stone check-in platforms so all 50 check-in landmarks are comfortably walkable
  for (let i = 0; i < CHECKIN_SPOTS.length; i++) {
    const spot = CHECKIN_SPOTS[i];
    const dist = Math.hypot(x - spot.x, z - spot.z);
    if (dist < 4.6) {
      const ramp = dist <= 3.6 ? 1 : 1 - (dist - 3.6);
      const platformH = -0.15 + ramp * 0.57;
      if (platformH > maxSurface) maxSurface = platformH;
    }
  }

  return maxSurface;
}

export const MAX_WALK_SLOPE_TAN = Math.tan((44 * Math.PI) / 180);

export interface CharacterStepState {
  x: number;
  y: number;
  z: number;
  heading: number;
  mode: Exclude<TraversalMode, 'boat'>;
  speed: number;
  wading?: boolean;
}

export function resolveCharacterStep(
  state: CharacterStepState,
  input: { moveX: number; moveZ: number; boost?: boolean; dive?: boolean; surface?: boolean },
  dt: number,
): CharacterStepState {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const moveLen = Math.hypot(input.moveX, input.moveZ);
  const nx = moveLen > 0.001 ? input.moveX / moveLen : 0;
  const nz = moveLen > 0.001 ? input.moveZ / moveLen : 0;
  const mag = Math.min(1, moveLen);

  let { x, y, z, heading, mode } = state;
  let wading = false;
  if (mag > 0.08) {
    const targetH = Math.atan2(-nx, -nz);
    let diff = targetH - heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    heading += diff * Math.min(1, clampedDt * 11);
  }

  const baseSpeed = mode === 'land' ? 5.6 : mode === 'swim' ? 4.3 : 3.8;
  const moveSpeed = baseSpeed * (input.boost ? 1.42 : 1.0) * mag;
  const stepDist = moveSpeed * clampedDt;

  let nextX = x + nx * stepDist;
  let nextZ = z + nz * stepDist;

  // Keep inside navigable archipelago
  const maxR = WORLD_RADIUS - 3.5;
  const r = Math.hypot(nextX, nextZ);
  if (r > maxR) {
    nextX = (nextX / r) * maxR;
    nextZ = (nextZ / r) * maxR;
  }

  const currentFloorY = islandWalkHeightAt(x, z);
  const targetFloorY = islandWalkHeightAt(nextX, nextZ);
  const bedY = lakebedHeightAt(nextX, nextZ);

  if (mode === 'land') {
    // Slope limit check prevents climbing near-vertical peaks cleanly
    if (stepDist > 0.0005 && targetFloorY > currentFloorY) {
      const slope = (targetFloorY - currentFloorY) / stepDist;
      if (slope > MAX_WALK_SLOPE_TAN) {
        nextX = x;
        nextZ = z;
      }
    }
    const finalFloor = islandWalkHeightAt(nextX, nextZ);
    const finalBed = lakebedHeightAt(nextX, nextZ);
    if (finalFloor < -0.52) {
      mode = 'swim';
      y = -0.26;
    } else if (finalFloor < 0.06) {
      // Shallow water auto-wading: feet walk naturally along the sandy shoreline slope
      mode = 'land';
      wading = true;
      y = Math.max(-0.48, Math.min(0.05, Math.max(finalFloor, finalBed)));
    } else {
      y = Math.max(0.02, finalFloor);
    }
  } else if (mode === 'swim') {
    if (targetFloorY >= 0.08 && !input.dive) {
      mode = 'land';
      wading = false;
      y = targetFloorY;
    } else if (targetFloorY >= -0.45 && targetFloorY < 0.08 && !input.dive) {
      // Entering shallow shoreline from deep water automatically transitions to wading
      mode = 'land';
      wading = true;
      y = Math.max(-0.45, targetFloorY);
    } else if (input.dive && bedY < -0.95) {
      mode = 'dive';
      y = -0.58;
    } else {
      // Buoyant surface float keeps chibi head & shoulders comfortably above water
      y = -0.26;
    }
  } else {
    // Dive mode with guaranteed floor & ceiling clamping (zero fall-through)
    const verticalVel = input.surface ? 2.4 : input.dive ? -1.9 : 0;
    y += verticalVel * clampedDt;
    const minDiveY = bedY + 0.44;
    if (y < minDiveY) y = minDiveY;
    if (y >= -0.28) {
      mode = 'swim';
      y = -0.26;
    }
  }

  return {
    x: nextX,
    y,
    z: nextZ,
    heading,
    mode,
    speed: moveSpeed,
    wading,
  };
}

export interface SwimPoseResult {
  bodyYOffset: number;
  bodyPitchX: number;
  bodyRollZ: number;
  headPitchX: number;
  hipPitchX: number;
  leftKneeX: number;
  rightKneeX: number;
  leftArmX: number;
  leftArmY: number;
  leftArmZ: number;
  rightArmX: number;
  rightArmY: number;
  rightArmZ: number;
  strokePulse: number;
}

/**
 * Pure kinematic solver for chibi treading water & breaststroke (bơi ếch nổi ngang ngực).
 * Rig convention: forward = -Z; arm rotation order = 'YXZ' (left ry > 0 & right ry < 0 sweep outward in front);
 * kneePivot.rotation.x < 0 bends heels backward behind thighs (anatomically correct frog kick).
 */
export function evaluateBreaststrokePose(
  mode: 'tread' | 'swim' | 'dive',
  time: number,
  speed = 0,
): SwimPoseResult {
  if (mode === 'tread') {
    const bob = Math.sin(time * 2.1) * 0.024;
    const scull = Math.sin(time * 2.8);
    const paddleOut = 0.38 + (scull * 0.5 + 0.5) * 0.44;
    const kick = Math.sin(time * 2.6);
    return {
      bodyYOffset: -0.37 + bob,
      bodyPitchX: -0.2,
      bodyRollZ: Math.sin(time * 1.35) * 0.022,
      headPitchX: 0.2,
      hipPitchX: -1.52,
      leftKneeX: -0.22 - Math.max(0, kick) * 0.24,
      rightKneeX: -0.22 - Math.max(0, -kick) * 0.24,
      leftArmX: 0.92 + Math.cos(time * 2.8) * 0.14,
      leftArmY: paddleOut,
      leftArmZ: -0.18,
      rightArmX: 0.92 + Math.cos(time * 2.8) * 0.14,
      rightArmY: -paddleOut,
      rightArmZ: 0.18,
      strokePulse: 0.14 + (scull * 0.5 + 0.5) * 0.16,
    };
  }

  const speedScale = Math.min(1.45, Math.max(0.85, speed / 4.2));
  const cadence = (mode === 'dive' ? 3.2 : 3.6) * speedScale;
  const u = ((time * cadence) / (Math.PI * 2)) % 1;
  const cycle = u < 0 ? u + 1 : u;

  // Smooth piecewise breaststroke phases:
  // 0.00-0.28 glide/reach -> 0.28-0.68 wide outward sweep & heel gather -> 0.68-1.00 inward recovery & frog-kick thrust
  const smooth = (x: number) => {
    const c = Math.max(0, Math.min(1, x));
    return c * c * (3 - 2 * c);
  };

  let armOut = 0.06;
  let armPitch = 1.44;
  let armFlare = 0.06;
  let kneeBend = -0.04;
  let hipBend = -1.92;
  let chestLift = 0;
  let strokePulse = 0.2;

  if (cycle < 0.28) {
    // Glide forward with hands skimming just under the surface and legs streamlined near waterline
    const p = smooth(cycle / 0.28);
    armOut = 0.06 + p * 0.04;
    armPitch = 1.44 + Math.sin(p * Math.PI) * 0.04;
    armFlare = 0.06;
    kneeBend = -0.04;
    hipBend = -1.92;
    chestLift = 0;
    strokePulse = 0.18 + (1 - p) * 0.28;
  } else if (cycle < 0.68) {
    // Wide symmetric horizontal outward sweep through the water + backward heel gather
    const p = smooth((cycle - 0.28) / 0.4);
    armOut = 0.1 + p * 1.06; // 0.10 -> 1.16 rad outward strictly in front hemisphere
    armPitch = 1.44 - p * 0.56; // dips cleanly under waterline to pull water back
    armFlare = 0.06 + p * 0.14;
    kneeBend = -0.04 - p * 0.9; // bends heels BACK behind thighs (-0.94 rad)
    hipBend = -1.92 + p * 0.4; // gentle thigh drop during gather (-1.52 rad)
    chestLift = p * 0.028;
    strokePulse = 0.35 + Math.sin(p * Math.PI) * 0.45;
  } else {
    // Hands tuck smoothly under chin back to glide + frog kick snaps straight back
    const p = smooth((cycle - 0.68) / 0.32);
    armOut = 1.16 - p * 1.1;
    armPitch = 0.88 + p * 0.56;
    armFlare = 0.2 - p * 0.14;
    kneeBend = -0.94 + p * 0.9;
    hipBend = -1.52 - p * 0.4;
    chestLift = (1 - p) * 0.028;
    strokePulse = 0.55 + Math.sin(p * Math.PI) * 0.45;
  }

  const isDive = mode === 'dive';
  return {
    bodyYOffset: isDive ? 0 : -0.32 + chestLift + Math.sin(time * 2.4) * 0.015,
    bodyPitchX: isDive ? -0.92 : -0.82 + chestLift * 1.1,
    bodyRollZ: Math.sin(cycle * Math.PI * 2) * 0.02,
    headPitchX: isDive ? 0.72 : 0.76 - chestLift * 0.6,
    hipPitchX: hipBend,
    leftKneeX: kneeBend,
    rightKneeX: kneeBend,
    leftArmX: armPitch,
    leftArmY: armOut,
    leftArmZ: -armFlare,
    rightArmX: armPitch,
    rightArmY: -armOut,
    rightArmZ: armFlare,
    strokePulse,
  };
}

export function clampCameraSafeY(camX: number, camZ: number, desiredY: number, minClearance: number = 0.55): number {
  const terrainFloor = islandWalkHeightAt(camX, camZ);
  const seabedFloor = lakebedHeightAt(camX, camZ);
  const safeMin = Math.max(terrainFloor, seabedFloor) + minClearance;
  return Math.max(desiredY, safeMin);
}

// ============================================================================
// AVATAR CHIBI CUSTOMIZATION
// ============================================================================

export const AVATAR_HAIR_STYLES: { id: AvatarHairStyle; label: string }[] = [
  { id: 'bob', label: 'Tóc ngắn ôm mặt' },
  { id: 'long', label: 'Tóc dài thướt tha' },
  { id: 'bun', label: 'Búi củ tỏi đôi' },
  { id: 'short_curl', label: 'Xoăn nhẹ thư sinh' },
  { id: 'twin_tails', label: 'Tóc hai chùm' },
];

export const AVATAR_OUTFIT_STYLES: { id: AvatarOutfitStyle; label: string }[] = [
  { id: 'sailor', label: 'Thủy thủ vịnh chiều' },
  { id: 'kimono', label: 'Áo choàng hoa anh đào' },
  { id: 'cardigan', label: 'Áo len ấm đôi' },
  { id: 'sundress', label: 'Váy dạo biển nhẹ' },
  { id: 'explorer', label: 'Nhà thám hiểm đảo' },
];

export const AVATAR_ACCESSORIES: { id: AvatarAccessory; label: string }[] = [
  { id: 'none', label: 'Tự nhiên' },
  { id: 'flower_crown', label: 'Vòng hoa anh đào' },
  { id: 'beret', label: 'Mũ nồi thơ mộng' },
  { id: 'ribbon', label: 'Nơ lụa hồng' },
  { id: 'scarf', label: 'Khăn choàng cổ ấm' },
  { id: 'star_pin', label: 'Kẹp tóc ngôi sao' },
];

export const AVATAR_COLOR_SWATCHES = [
  '#231b1a',
  '#5d3a2c',
  '#d49a6a',
  '#f2d3b1',
  '#c96a7a',
  '#8c72b8',
  '#4e8a88',
  '#354b6e',
  '#e5a94c',
  '#f3e9dc',
];

export const DEFAULT_AVATAR_CUSTOMIZATION: AvatarCustomization = {
  hairStyle: 'long',
  hairColor: '#241a18',
  outfitStyle: 'cardigan',
  outfitColor: '#c46f7b',
  accessory: 'flower_crown',
  skinTone: '#f4cbb4',
};

// ============================================================================
// GIFT ITEMS & 30 LOVE-THEMED WILDLIFE SPECIES
// ============================================================================

export interface GiftItemDef {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export const GIFT_ITEMS: GiftItemDef[] = [
  { id: 'hoa_dao', name: 'Cánh Hoa Anh Đào', description: 'Nhụy hồng thơm dịu mùi mùa xuân.', icon: '🌸' },
  { id: 'hat_sen', name: 'Hạt Sen Rang Mật', description: 'Bùi ngọt ấm áp hương hồ tĩnh lặng.', icon: '🪷' },
  { id: 'ca_nho', name: 'Cá Cơm Bạc Tươi', description: 'Món khoái khẩu của các loài chim và thủy sinh.', icon: '🐟' },
  { id: 'banh_ngot', name: 'Bánh Nếp Trăng Non', description: 'Dẻo mềm với nhân đậu xanh thoảng hương hoa nhài.', icon: '🍡' },
  { id: 'cacao_am', name: 'Tách Trà Sen Nóng', description: 'Ướp sương sớm dịu nhẹ tâm hồn.', icon: '🍵' },
  { id: 'so_ngoc', name: 'Vỏ Sò Ánh Ngọc', description: 'Lấp lánh sắc hồng tím tìm thấy dưới đáy vịnh.', icon: '🐚' },
  { id: 'chuong_nho', name: 'Chuông Gió Đồng', description: 'Ngân vang thanh mảnh khi có gió nhẹ.', icon: '🔔' },
  { id: 'mat_ong', name: 'Mật Hoa Rừng Ngọt', description: 'Sánh vàng dịu ngọt tự nhiên.', icon: '🍯' },
];

export interface LoveCreatureDef {
  id: string;
  name: string;
  habitat: CreatureHabitat;
  title: string;
  description: string;
  x: number;
  z: number;
  y: number;
  primaryColor: string;
  accentColor: string;
  scale: number;
  favoriteGiftId: string;
  dislikedGiftId: string;
  specialAnim: 'heart_dance' | 'twirl_leap' | 'wing_flutter' | 'bubble_kiss';
  petGiftMessage: string;
}

export const LOVE_CREATURES: LoveCreatureDef[] = [
  // 10 LAND CREATURES
  { id: 'cr-deer-heart', name: 'Hươu Sao Trái Tim', habitat: 'land', title: 'Sứ giả rừng thông', description: 'Lông nâu mịn có đốm trắng hình tim trên trán.', x: -46, z: -48, y: 1.2, primaryColor: '#c9885b', accentColor: '#fff0e6', scale: 1.0, favoriteGiftId: 'hoa_dao', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Hươu Sao dúi nhẹ vào tay bạn một bông hoa anh đào rơi.' },
  { id: 'cr-fox-twin', name: 'Cáo Tuyết Đuôi Hoa', habitat: 'land', title: 'Hộ vệ đồi trăng', description: 'Chiếc đuôi xù mềm mại luôn vẫy nhịp khi gặp cặp đôi.', x: -94, z: 16, y: 1.1, primaryColor: '#f6efe9', accentColor: '#f29cb8', scale: 0.92, favoriteGiftId: 'banh_ngot', dislikedGiftId: 'so_ngoc', specialAnim: 'twirl_leap', petGiftMessage: 'Cáo Tuyết xoay vòng vui sướng và nhặt tặng bạn viên sỏi hồng.' },
  { id: 'cr-bunny-sakura', name: 'Thỏ Ngọc Anh Đào', habitat: 'land', title: 'Bé thỏ vườn đào', description: 'Đôi tai dài phớt hồng khẽ rung theo tiếng gió.', x: -64, z: 44, y: 1.0, primaryColor: '#fde8ee', accentColor: '#f48fa9', scale: 0.85, favoriteGiftId: 'hoa_dao', dislikedGiftId: 'cacao_am', specialAnim: 'heart_dance', petGiftMessage: 'Thỏ Ngọc nhảy cẫng và đặt cánh hoa lên mũi thuyền.' },
  { id: 'cr-shiba-mate', name: 'Cún Shiba Khăn Đỏ', habitat: 'land', title: 'Người gác cầu gỗ', description: 'Chú cún thân thiện thích đón khách ở đầu cầu đá.', x: 24, z: -58, y: 1.0, primaryColor: '#e29e58', accentColor: '#d84f5c', scale: 0.95, favoriteGiftId: 'banh_ngot', dislikedGiftId: 'cacao_am', specialAnim: 'twirl_leap', petGiftMessage: 'Shiba vẫy đuôi tít mù rồi cắp chiếc chuông đồng nhỏ mang về.' },
  { id: 'cr-red-panda', name: 'Gấu Trúc Đỏ Tỉ Muội', habitat: 'land', title: 'Bạn rừng trúc', description: 'Ngồi ôm cành trúc non và thích được gãi đầu.', x: 66, z: -66, y: 1.1, primaryColor: '#c95c3c', accentColor: '#35221b', scale: 0.95, favoriteGiftId: 'mat_ong', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Gấu Trúc Đỏ giơ hai tay làm dáng trái tim siêu dễ thương.' },
  { id: 'cr-cat-lantern', name: 'Mèo Tam Thể Hoa Đăng', habitat: 'land', title: 'Mèo cầu duyên', description: 'Đeo chiếc chuông đồng cầu duyên quanh cổ.', x: 6, z: -120, y: 1.2, primaryColor: '#f7ece0', accentColor: '#e59254', scale: 0.88, favoriteGiftId: 'ca_nho', dislikedGiftId: 'mat_ong', specialAnim: 'twirl_leap', petGiftMessage: 'Mèo Tam Thể dụi má vào bạn rồi tha chiếc lá phong đỏ về.' },
  { id: 'cr-squirrel-nut', name: 'Sóc Nâu Hạt Dẻ', habitat: 'land', title: 'Nhạc sĩ tán phong', description: 'Nhanh nhẹn chuyền cành ở đảo phía nam.', x: -16, z: 92, y: 1.1, primaryColor: '#a6683c', accentColor: '#f4dcc2', scale: 0.78, favoriteGiftId: 'hat_sen', dislikedGiftId: 'cacao_am', specialAnim: 'twirl_leap', petGiftMessage: 'Sóc Nâu tặng bạn hai hạt dẻ bóng loáng may mắn.' },
  { id: 'cr-hedgehog-moss', name: 'Nhím Nhỏ Bờ Rêu', habitat: 'land', title: 'Cư dân thác bạc', description: 'Lông mềm màu kem điểm vài cánh hoa li ti.', x: 74, z: 46, y: 1.0, primaryColor: '#d9c8b4', accentColor: '#f2a2b8', scale: 0.75, favoriteGiftId: 'mat_ong', dislikedGiftId: 'so_ngoc', specialAnim: 'heart_dance', petGiftMessage: 'Nhím Nhỏ cuộn tròn dễ thương và lăn lại gần chân bạn.' },
  { id: 'cr-lamb-cloud', name: 'Cừu Bông Mây Hồng', habitat: 'land', title: 'Đám mây đồng cỏ', description: 'Bộ lông bồng bềnh tựa dải mây hoàng hôn.', x: 108, z: -22, y: 1.1, primaryColor: '#faf4ef', accentColor: '#f5b2c4', scale: 0.96, favoriteGiftId: 'hat_sen', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Cừu Bông cọ nhẹ bộ lông mềm và tặng bạn sợi ruy băng.' },
  { id: 'cr-otter-dock', name: 'Rái Cá Bến Đá', habitat: 'land', title: 'Thợ sưu tầm vỏ sò', description: 'Thích nằm ngửa trên bến gỗ cầm vỏ sò ngọc.', x: 34, z: 16, y: 0.85, primaryColor: '#7c5d49', accentColor: '#e8d7c6', scale: 0.9, favoriteGiftId: 'so_ngoc', dislikedGiftId: 'hoa_dao', specialAnim: 'bubble_kiss', petGiftMessage: 'Rái Cá giơ cao viên sỏi trái tim lên tặng hai bạn.' },

  // 10 WATER CREATURES
  { id: 'cr-swan-silver', name: 'Thiên Nga Bạc Uyên Ương', habitat: 'water', title: 'Biểu tượng thủy chung', description: 'Cổ uốn chữ S thanh tao, luôn bơi thành đôi.', x: -18, z: 22, y: 0.02, primaryColor: '#fffbf7', accentColor: '#f4b6c2', scale: 1.05, favoriteGiftId: 'hat_sen', dislikedGiftId: 'mat_ong', specialAnim: 'heart_dance', petGiftMessage: 'Hai chú thiên nga chụm mỏ thành hình trái tim tuyệt đẹp.' },
  { id: 'cr-koi-couple', name: 'Koi Song Hỷ Khổng Tước', habitat: 'water', title: 'Cá thần cầu duyên', description: 'Vảy cam ánh kim lấp lánh dưới mặt nước trong.', x: 12, z: -22, y: -0.32, primaryColor: '#f68b54', accentColor: '#fff8ec', scale: 1.0, favoriteGiftId: 'hat_sen', dislikedGiftId: 'cacao_am', specialAnim: 'twirl_leap', petGiftMessage: 'Koi Song Hỷ bật nhảy tung bọt nước lấp lánh quanh bạn.' },
  { id: 'cr-dolphin-rose', name: 'Cá Heo Phớt Hồng', habitat: 'water', title: 'Vũ công vịnh xanh', description: 'Thân hồng phấn hay bật nhảy theo nhịp chèo.', x: -58, z: -12, y: -0.2, primaryColor: '#f6b8cb', accentColor: '#fff2f6', scale: 1.15, favoriteGiftId: 'ca_nho', dislikedGiftId: 'hoa_dao', specialAnim: 'twirl_leap', petGiftMessage: 'Cá Heo Hồng thổi vòng bong bóng trái tim rực rỡ.' },
  { id: 'cr-seal-moon', name: 'Hải Cẩu Trăng Non', habitat: 'water', title: 'Bé tròn vịnh nam', description: 'Mắt long lanh đen nhánh rất thích được vuốt ve.', x: 46, z: 76, y: 0.0, primaryColor: '#e4e8ee', accentColor: '#8ea8c3', scale: 0.96, favoriteGiftId: 'ca_nho', dislikedGiftId: 'banh_ngot', specialAnim: 'bubble_kiss', petGiftMessage: 'Hải Cẩu vỗ hai vây tanh tách chúc mừng hai bạn.' },
  { id: 'cr-turtle-jade', name: 'Rùa Ngọc Bình An', habitat: 'water', title: 'Cụ rùa rặng san hô', description: 'Mai phủ rêu xanh phát sáng dịu vào ban đêm.', x: -82, z: -64, y: -0.4, primaryColor: '#5ea694', accentColor: '#d9b56c', scale: 1.0, favoriteGiftId: 'hat_sen', dislikedGiftId: 'chuong_nho', specialAnim: 'bubble_kiss', petGiftMessage: 'Rùa Ngọc chậm rãi mang tặng bạn viên ngọc trai nhỏ.' },
  { id: 'cr-mandarin-duck', name: 'Vịt Uyên Ương Sắc Màu', habitat: 'water', title: 'Đôi cánh cầu vồng', description: 'Bộ lông rực rỡ sắc cam tím xanh trên hồ.', x: 32, z: -42, y: 0.0, primaryColor: '#e08b4f', accentColor: '#578778', scale: 0.85, favoriteGiftId: 'hat_sen', dislikedGiftId: 'cacao_am', specialAnim: 'heart_dance', petGiftMessage: 'Vịt Uyên Ương xoay vòng làm gợn sóng lung linh.' },
  { id: 'cr-seahorse-gold', name: 'Cá Ngựa Hoàng Kim', habitat: 'water', title: 'Báu vật đáy hồ', description: 'Đuôi xoắn vàng nhạt nấp quanh rặng sen sâu.', x: 86, z: -42, y: -0.6, primaryColor: '#f5cb6e', accentColor: '#fff0c4', scale: 0.9, favoriteGiftId: 'so_ngoc', dislikedGiftId: 'banh_ngot', specialAnim: 'bubble_kiss', petGiftMessage: 'Cá Ngựa nhả chuỗi bọt ánh vàng khi bạn lặn xuống gần.' },
  { id: 'cr-jelly-aurora', name: 'Sứa Pha Lê Cực Quang', habitat: 'water', title: 'Đèn lồng dưới đáy biển', description: 'Dù trong suốt phát quang xanh ngọc tím dịu.', x: -34, z: 108, y: -0.55, primaryColor: '#88e8f2', accentColor: '#d6a4ff', scale: 1.05, favoriteGiftId: 'so_ngoc', dislikedGiftId: 'mat_ong', specialAnim: 'bubble_kiss', petGiftMessage: 'Sứa Pha Lê tỏa nhịp sáng xanh ngọc đồng điệu với nhịp tim.' },
  { id: 'cr-narwhal-mini', name: 'Kỳ Lân Biển Tí Hon', habitat: 'water', title: 'Hoàng tử biển đêm', description: 'Chiếc sừng xoắn pha lê phát sáng vùng vịnh đông.', x: 118, z: 48, y: -0.25, primaryColor: '#b8d7f5', accentColor: '#ffe79e', scale: 1.1, favoriteGiftId: 'ca_nho', dislikedGiftId: 'hoa_dao', specialAnim: 'twirl_leap', petGiftMessage: 'Kỳ Lân Biển chạm nhẹ sừng phát ra tia sao nhỏ.' },
  { id: 'cr-starfish-coral', name: 'Sao Biển San Hô Hồng', habitat: 'water', title: 'Ngôi sao đáy cát', description: 'Nghỉ ngơi trên bãi cát trắng vùng nước nông.', x: -108, z: 54, y: -0.75, primaryColor: '#f5848e', accentColor: '#ffe0a8', scale: 0.92, favoriteGiftId: 'so_ngoc', dislikedGiftId: 'cacao_am', specialAnim: 'heart_dance', petGiftMessage: 'Sao Biển vươn năm cánh rạng rỡ khi thấy bạn lặn tới.' },

  // 10 SKY CREATURES
  { id: 'cr-crane-dawn', name: 'Hạc Trắng Đón Bình Minh', habitat: 'sky', title: 'Cánh hạc thiên thanh', description: 'Sải cánh thanh mảnh bay vòng quanh đền cổ.', x: 2, z: -98, y: 7.5, primaryColor: '#fffdf9', accentColor: '#e85f6a', scale: 1.05, favoriteGiftId: 'hat_sen', dislikedGiftId: 'mat_ong', specialAnim: 'wing_flutter', petGiftMessage: 'Hạc Trắng hạ thấp cánh thả chiếc lông vũ trắng muốt.' },
  { id: 'cr-butterfly-wisteria', name: 'Bướm Tử Đằng Tím', habitat: 'sky', title: 'Nàng tiên hoa tím', description: 'Đôi cánh ánh tím biếc rải phấn sáng nhẹ.', x: -94, z: 6, y: 3.4, primaryColor: '#c298f5', accentColor: '#ffe4f2', scale: 0.9, favoriteGiftId: 'mat_ong', dislikedGiftId: 'ca_nho', specialAnim: 'wing_flutter', petGiftMessage: 'Đàn Bướm Tử Đằng bay lượn tạo vòng hoa quanh bạn.' },
  { id: 'cr-firefly-queen', name: 'Đom Đóm Hoa Đăng', habitat: 'sky', title: 'Ngọn đèn biết bay', description: 'Ánh sáng vàng mật ong nhấp nháy theo điệu nhạc.', x: -24, z: -12, y: 3.0, primaryColor: '#ffe88a', accentColor: '#ffaa55', scale: 0.9, favoriteGiftId: 'mat_ong', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Đom Đóm Hoa Đăng vẽ một hình trái tim sáng giữa không trung.' },
  { id: 'cr-kingfisher-jade', name: 'Chim Bói Cá Ngọc Bích', habitat: 'sky', title: 'Thợ săn tí hon', description: 'Lông xanh ngọc óng ánh đậu hờ trên mặt hồ.', x: 46, z: -26, y: 3.6, primaryColor: '#48c2b4', accentColor: '#f29f58', scale: 0.85, favoriteGiftId: 'ca_nho', dislikedGiftId: 'hoa_dao', specialAnim: 'wing_flutter', petGiftMessage: 'Chim Bói Cá hót vang lảnh lót rồi nhào lộn chào bạn.' },
  { id: 'cr-dove-ribbon', name: 'Bồ Câu Dải Lụa', habitat: 'sky', title: 'Sứ giả thư tình', description: 'Mang dải lụa hồng nhạt bay ngang cầu vòm đá.', x: -4, z: -26, y: 6.2, primaryColor: '#f9f5f0', accentColor: '#f49bb4', scale: 0.95, favoriteGiftId: 'hat_sen', dislikedGiftId: 'ca_nho', specialAnim: 'wing_flutter', petGiftMessage: 'Bồ Câu thả xuống một phong thư ước nguyện thơm hương hoa.' },
  { id: 'cr-owl-starlight', name: 'Cú Mèo Ánh Sao', habitat: 'sky', title: 'Người bạn đêm thanh', description: 'Đôi mắt tròn to dịu dàng bên ngọn hải đăng.', x: 102, z: -12, y: 6.8, primaryColor: '#b59b84', accentColor: '#ffe49e', scale: 0.96, favoriteGiftId: 'ca_nho', dislikedGiftId: 'hoa_dao', specialAnim: 'twirl_leap', petGiftMessage: 'Cú Mèo nghiêng đầu 180 độ đáng yêu và kêu nhẹ.' },
  { id: 'cr-dragonfly-amber', name: 'Chuồn Chuồn Hổ Phách', habitat: 'sky', title: 'Cánh mỏng hoàng hôn', description: 'Cánh trong suốt phản chiếu bảy sắc nắng chiều.', x: 18, z: 42, y: 2.6, primaryColor: '#f2b85c', accentColor: '#99e6ea', scale: 0.88, favoriteGiftId: 'mat_ong', dislikedGiftId: 'so_ngoc', specialAnim: 'wing_flutter', petGiftMessage: 'Chuồn Chuồn bay sát vai bạn rồi nhảy múa trên sóng.' },
  { id: 'cr-swallow-pair', name: 'Chim Én Đôi Mùa Xuân', habitat: 'sky', title: 'Tín hiệu sum vầy', description: 'Đuôi chẻ đôi bay lướt nhẹ sát mặt nước.', x: -56, z: 86, y: 5.2, primaryColor: '#3c527a', accentColor: '#f7d8b5', scale: 0.9, favoriteGiftId: 'hoa_dao', dislikedGiftId: 'so_ngoc', specialAnim: 'wing_flutter', petGiftMessage: 'Chim Én Đôi chao liệng song song thật ăn ý.' },
  { id: 'cr-phoenix-mini', name: 'Tiểu Loan Phượng Hoàng Hôn', habitat: 'sky', title: 'Linh điểu ánh vàng', description: 'Chiếc đuôi dài rủ dải ánh sáng cam hồng rực.', x: 64, z: 92, y: 8.2, primaryColor: '#f57e68', accentColor: '#ffe184', scale: 1.12, favoriteGiftId: 'chuong_nho', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Tiểu Loan Phượng tung dải bụi vàng óng ánh chúc phúc.' },
  { id: 'cr-moth-luna', name: 'Bướm Đêm Nguyệt Quế', habitat: 'sky', title: 'Nàng thơ biển đêm', description: 'Cánh xanh bạc hà phát sáng dịu dưới ánh sao.', x: -116, z: -28, y: 4.5, primaryColor: '#a6f2d8', accentColor: '#fff8d6', scale: 0.95, favoriteGiftId: 'hoa_dao', dislikedGiftId: 'ca_nho', specialAnim: 'wing_flutter', petGiftMessage: 'Bướm Nguyệt Quế đậu nhẹ lên tay bạn tỏa sáng êm dịu.' },

  // +17 ADDITIONAL LAND CREATURES (total 27 land)
  { id: 'cr-corgi-cloud', name: 'Corgi Mây Hoàng Hôn', habitat: 'land', title: 'Bạn thân bến Tây', description: 'Chân ngắn mũm mĩm hay chạy lon ton đón gió.', x: -48, z: 12, y: 1.05, primaryColor: '#f2b872', accentColor: '#fff7ef', scale: 0.88, favoriteGiftId: 'banh_ngot', dislikedGiftId: 'so_ngoc', specialAnim: 'twirl_leap', petGiftMessage: 'Corgi lắc mông tít mù rồi dúi vào chân bạn viên đá cuội.' },
  { id: 'cr-alpaca-rose', name: 'Alpaca Lông Phớt Hồng', habitat: 'land', title: 'Hoàng tử đồi cỏ', description: 'Cổ cao duyên dáng, bộ lông mịn như kẹo bông.', x: -112, z: -32, y: 1.25, primaryColor: '#f8e6ec', accentColor: '#f2a4bc', scale: 1.08, favoriteGiftId: 'hoa_dao', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Alpaca khẽ dụi má vào vai bạn thật ấm áp.' },
  { id: 'cr-raccoon-tea', name: 'Gấu Mèo Pha Trà', habitat: 'land', title: 'Cư dân bến trúc', description: 'Đeo tạp dề nhỏ thích ngồi nhâm nhi bên suối.', x: 38, z: -8, y: 1.0, primaryColor: '#8d8b94', accentColor: '#f4ece1', scale: 0.92, favoriteGiftId: 'cacao_am', dislikedGiftId: 'so_ngoc', specialAnim: 'twirl_leap', petGiftMessage: 'Gấu Mèo đưa hai tay mời bạn một hạt sen thơm.' },
  { id: 'cr-deer-mist', name: 'Hoẵng Nhỏ Sương Mai', habitat: 'land', title: 'Tiên tử rừng phong', description: 'Bước chân nhẹ tênh trên thảm lá đỏ ven hồ.', x: -56, z: -116, y: 1.2, primaryColor: '#d99e70', accentColor: '#fae8d4', scale: 0.98, favoriteGiftId: 'hat_sen', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Hoẵng Nhỏ chớp mắt dịu dàng rồi thả lá phong đỏ.' },
  { id: 'cr-cat-sakura', name: 'Mèo Mướp Hoa Đào', habitat: 'land', title: 'Hoàng thượng vịnh hồng', description: 'Thích nằm sưởi nắng dưới tán hoa anh đào rơi.', x: -94, z: -74, y: 1.15, primaryColor: '#f5b89a', accentColor: '#fff0e6', scale: 0.86, favoriteGiftId: 'ca_nho', dislikedGiftId: 'hoa_dao', specialAnim: 'twirl_leap', petGiftMessage: 'Mèo Hoa Đào kêu gừ gừ rồi cuộn tròn cạnh bạn.' },
  { id: 'cr-bunny-moon', name: 'Thỏ Bông Ánh Trăng', habitat: 'land', title: 'Sứ giả cung trăng', description: 'Lông trắng ngà ánh bạc mỗi khi đêm buông.', x: -72, z: 108, y: 1.05, primaryColor: '#eef2fa', accentColor: '#c9b8f5', scale: 0.84, favoriteGiftId: 'banh_ngot', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Thỏ Ánh Trăng bật nhảy vẽ đường cong sáng mịn.' },
  { id: 'cr-fox-amber', name: 'Cáo Đỏ Hổ Phách', habitat: 'land', title: 'Linh thú cổng Torii', description: 'Đuôi dài rực sắc hoàng hôn quanh đảo đền cổ.', x: 56, z: -114, y: 1.2, primaryColor: '#d96c45', accentColor: '#fff2e2', scale: 0.94, favoriteGiftId: 'banh_ngot', dislikedGiftId: 'so_ngoc', specialAnim: 'twirl_leap', petGiftMessage: 'Cáo Hổ Phách xoay vòng thả ra tia sáng vàng ấm.' },
  { id: 'cr-panda-jade', name: 'Gấu Trúc Bé Ngọc Bích', habitat: 'land', title: 'Bạn thân đảo đông', description: 'Ôm mầm trúc non và ngáp ngủ siêu đáng yêu.', x: 122, z: 24, y: 1.25, primaryColor: '#f7f7f5', accentColor: '#2a262c', scale: 1.04, favoriteGiftId: 'hat_sen', dislikedGiftId: 'so_ngoc', specialAnim: 'heart_dance', petGiftMessage: 'Gấu Trúc lăn một vòng rồi tặng bạn búp lá non.' },
  { id: 'cr-penguin-love', name: 'Chim Cánh Cụt Nơ Hồng', habitat: 'land', title: 'Đôi bước lạch bạch', description: 'Thích đi lắc lư trên bãi cát sát mép nước.', x: 106, z: 72, y: 1.05, primaryColor: '#3c4b66', accentColor: '#f6a8bf', scale: 0.86, favoriteGiftId: 'ca_nho', dislikedGiftId: 'mat_ong', specialAnim: 'twirl_leap', petGiftMessage: 'Cánh Cụt nhỏ tặng bạn viên sỏi tròn bóng loáng.' },
  { id: 'cr-duckling-daisy', name: 'Vịt Con Hoa Cúc', habitat: 'land', title: 'Bé vàng ven bến', description: 'Đội bông cúc nhỏ trên đầu chạy theo gió chiều.', x: 18, z: 12, y: 0.95, primaryColor: '#fae07a', accentColor: '#f2994a', scale: 0.72, favoriteGiftId: 'hat_sen', dislikedGiftId: 'cacao_am', specialAnim: 'twirl_leap', petGiftMessage: 'Vịt Con kêu chíp chíp vui mừng bên chân bạn.' },
  { id: 'cr-hamster-mochi', name: 'Hamster Mochi Đào', habitat: 'land', title: 'Viên bánh tròn xoe', description: 'Má phính đầy hạt hướng dương thơm bùi.', x: -16, z: -12, y: 0.92, primaryColor: '#f7d6c4', accentColor: '#e89ba8', scale: 0.7, favoriteGiftId: 'hat_sen', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Hamster Mochi vỗ má phính tặng bạn một hạt sen.' },
  { id: 'cr-frog-lotus', name: 'Ếch Xanh Lá Sen', habitat: 'land', title: 'Nhạc công đêm mưa', description: 'Ngồi trên đá rêu cất tiếng gọi mùa thương.', x: -24, z: -126, y: 0.98, primaryColor: '#76c48c', accentColor: '#f7f0b2', scale: 0.76, favoriteGiftId: 'mat_ong', dislikedGiftId: 'cacao_am', specialAnim: 'twirl_leap', petGiftMessage: 'Ếch Xanh nhảy lên không trung tạo vòng sóng tròn.' },
  { id: 'cr-koala-breeze', name: 'Koala Gió Biển', habitat: 'land', title: 'Cư dân mũi đá bắc', description: 'Đôi tai tròn bông hay ngủ gật dịu dàng.', x: 112, z: -42, y: 1.2, primaryColor: '#a7b0ba', accentColor: '#e9ecf0', scale: 0.94, favoriteGiftId: 'hoa_dao', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Koala mở mắt lơ mơ và ôm nhẹ bàn tay bạn.' },
  { id: 'cr-fawn-star', name: 'Nai Con Sao Rơi', habitat: 'land', title: 'Thần thú đảo nam', description: 'Lưng điểm chòm sao trắng lấp lánh dưới trăng.', x: -26, z: 152, y: 1.15, primaryColor: '#cfa27e', accentColor: '#fff5c8', scale: 0.98, favoriteGiftId: 'hoa_dao', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Nai Con cúi đầu chạm mũi chúc hai bạn hạnh phúc.' },
  { id: 'cr-cat-sailor', name: 'Mèo Thủy Thủ Trắng', habitat: 'land', title: 'Thủy thủ bãi đông', description: 'Quàng khăn xanh biển thích ngắm thuyền qua lại.', x: 76, z: 16, y: 1.0, primaryColor: '#f8f5f0', accentColor: '#4c7ea8', scale: 0.85, favoriteGiftId: 'ca_nho', dislikedGiftId: 'hoa_dao', specialAnim: 'twirl_leap', petGiftMessage: 'Mèo Thủy Thủ giơ tay chào cực kỳ ngộ nghĩnh.' },
  { id: 'cr-squirrel-maple', name: 'Sóc Đỏ Rừng Phong', habitat: 'land', title: 'Tí hon vách núi', description: 'Đuôi xù ánh cam thích gom cánh hoa khô.', x: 64, z: 126, y: 1.25, primaryColor: '#d47448', accentColor: '#fbe4ca', scale: 0.78, favoriteGiftId: 'hat_sen', dislikedGiftId: 'so_ngoc', specialAnim: 'twirl_leap', petGiftMessage: 'Sóc Đỏ đặt chiếc nơ lá nhỏ trước mặt bạn.' },
  { id: 'cr-sheep-cotton', name: 'Cừu Nhỏ Bông Tuyết', habitat: 'land', title: 'Đám mây hiền lành', description: 'Dạo chơi bình yên gần đảo cầu vòm.', x: 34, z: 78, y: 1.1, primaryColor: '#fbf7f2', accentColor: '#e8c4c8', scale: 0.92, favoriteGiftId: 'hoa_dao', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Cừu Nhỏ cọ nhẹ mũi tạo cảm giác ấm áp.' },

  // +17 ADDITIONAL WATER CREATURES (total 27 water)
  { id: 'cr-koi-sakura', name: 'Koi Hồng Hoa Đào', habitat: 'water', title: 'Dải lụa dưới gương nước', description: 'Vây dài uyển chuyển lượn quanh cánh hoa trôi.', x: -32, z: -28, y: -0.35, primaryColor: '#f6a2b8', accentColor: '#fff5f7', scale: 0.96, favoriteGiftId: 'hat_sen', dislikedGiftId: 'cacao_am', specialAnim: 'twirl_leap', petGiftMessage: 'Koi Hồng uốn mình tạo hình trái tim trên sóng.' },
  { id: 'cr-dolphin-star', name: 'Cá Heo Ánh Sao', habitat: 'water', title: 'Sứ giả đêm phát sáng', description: 'Dạ quang xanh lam dịu khi hoàng hôn tắt nắng.', x: 24, z: 54, y: -0.25, primaryColor: '#8cbef2', accentColor: '#e6f6ff', scale: 1.15, favoriteGiftId: 'ca_nho', dislikedGiftId: 'hoa_dao', specialAnim: 'twirl_leap', petGiftMessage: 'Cá Heo Ánh Sao phun cầu vồng bọt nước.' },
  { id: 'cr-turtle-amber', name: 'Rùa Con Hổ Phách', habitat: 'water', title: 'Nhà thám hiểm đáy cát', description: 'Bơi thong dong giữa sỏi trắng và tia nắng.', x: 8, z: -6, y: -0.45, primaryColor: '#d99e52', accentColor: '#78b08a', scale: 0.88, favoriteGiftId: 'hat_sen', dislikedGiftId: 'chuong_nho', specialAnim: 'bubble_kiss', petGiftMessage: 'Rùa Con nhả chuỗi bong bóng lấp lánh.' },
  { id: 'cr-jelly-rose', name: 'Sứa Hồng Pha Lê', habitat: 'water', title: 'Đèn lồng hoa anh đào', description: 'Lắc lư nhịp nhàng dưới làn nước trong veo.', x: -68, z: -26, y: -0.58, primaryColor: '#f5a6cc', accentColor: '#ffe8f4', scale: 1.0, favoriteGiftId: 'so_ngoc', dislikedGiftId: 'mat_ong', specialAnim: 'bubble_kiss', petGiftMessage: 'Sứa Hồng tỏa ánh sáng ấm áp quanh bạn.' },
  { id: 'cr-swan-pearl', name: 'Thiên Nga Ngọc Trai', habitat: 'water', title: 'Nữ hoàng vịnh nam', description: 'Bộ lông trắng ngần soi bóng nước ngọc.', x: -42, z: 72, y: 0.02, primaryColor: '#fffdf9', accentColor: '#e8d4b8', scale: 1.06, favoriteGiftId: 'hat_sen', dislikedGiftId: 'mat_ong', specialAnim: 'heart_dance', petGiftMessage: 'Thiên Nga nghiêng cổ thanh tao chào hai bạn.' },
  { id: 'cr-whale-baby', name: 'Cá Voi Tí Hon Mây Xanh', habitat: 'water', title: 'Người bạn đại dương', description: 'Thân tròn bầu bĩnh thích hát cùng sóng chiều.', x: 82, z: -12, y: -0.42, primaryColor: '#7aa6d9', accentColor: '#edf5ff', scale: 1.32, favoriteGiftId: 'ca_nho', dislikedGiftId: 'hoa_dao', specialAnim: 'bubble_kiss', petGiftMessage: 'Cá Voi Tí Hon ngân vang điệu ru êm ái.' },
  { id: 'cr-seahorse-coral', name: 'Cá Ngựa San Hô', habitat: 'water', title: 'Nghệ sĩ đáy hồ', description: 'Ẩn hiện duyên dáng quanh khóm san hô tím.', x: -96, z: 32, y: -0.62, primaryColor: '#f28b82', accentColor: '#ffe6c2', scale: 0.88, favoriteGiftId: 'so_ngoc', dislikedGiftId: 'banh_ngot', specialAnim: 'bubble_kiss', petGiftMessage: 'Cá Ngựa vẫy vây lưng nhỏ xíu thật dễ thương.' },
  { id: 'cr-starfish-gold', name: 'Sao Biển Nắng Vàng', habitat: 'water', title: 'Mảnh sao rơi đáy vịnh', description: 'Lấp lánh dưới đáy cát vàng vùng nước nông.', x: 52, z: 34, y: -0.7, primaryColor: '#f7c95e', accentColor: '#fff5c8', scale: 0.9, favoriteGiftId: 'so_ngoc', dislikedGiftId: 'cacao_am', specialAnim: 'heart_dance', petGiftMessage: 'Sao Biển tỏa sáng lung linh dưới ánh nắng.' },
  { id: 'cr-koi-gold', name: 'Koi Hoàng Kim Song Ngư', habitat: 'water', title: 'Báu vật cầu vòm', description: 'Vảy vàng rực rỡ mang lời chúc sung túc.', x: -12, z: -48, y: -0.3, primaryColor: '#f5be4f', accentColor: '#fff8d4', scale: 1.02, favoriteGiftId: 'hat_sen', dislikedGiftId: 'cacao_am', specialAnim: 'twirl_leap', petGiftMessage: 'Koi Hoàng Kim bật nhảy đón ánh hoàng hôn.' },
  { id: 'cr-otter-river', name: 'Rái Cá Bơi Ngửa', habitat: 'water', title: 'Cặp đôi vui tính', description: 'Thường nắm tay nhau trôi nhẹ trên mặt nước.', x: 20, z: -88, y: 0.0, primaryColor: '#8d6c56', accentColor: '#f0dfd0', scale: 0.9, favoriteGiftId: 'so_ngoc', dislikedGiftId: 'hoa_dao', specialAnim: 'bubble_kiss', petGiftMessage: 'Rái Cá tặng bạn viên ngọc trai ánh hồng.' },
  { id: 'cr-narwhal-pink', name: 'Kỳ Lân Biển Hồng', habitat: 'water', title: 'Cổ tích vịnh Tây', description: 'Sừng pha lê lấp lánh dưới làn sóng tím nhạt.', x: -112, z: -6, y: -0.28, primaryColor: '#f2bed2', accentColor: '#fff2a8', scale: 1.08, favoriteGiftId: 'ca_nho', dislikedGiftId: 'hoa_dao', specialAnim: 'twirl_leap', petGiftMessage: 'Kỳ Lân Hồng khẽ chạm mũi đầy yêu thương.' },
  { id: 'cr-seal-peach', name: 'Hải Cẩu Má Đào', habitat: 'water', title: 'Bánh bao dưới nước', description: 'Hai má phớt hồng nổi bồng bềnh quanh bến.', x: -24, z: 42, y: 0.0, primaryColor: '#f2e8e4', accentColor: '#f2a4b4', scale: 0.92, favoriteGiftId: 'ca_nho', dislikedGiftId: 'banh_ngot', specialAnim: 'bubble_kiss', petGiftMessage: 'Hải Cẩu Má Đào vỗ tay reo mừng rộn rã.' },
  { id: 'cr-ray-moon', name: 'Cá Đuối Ánh Trăng', habitat: 'water', title: 'Cánh chim đáy sâu', description: 'Lướt êm ái như tấm lụa giữa rặng san hô.', x: 94, z: 98, y: -0.58, primaryColor: '#7b9ec9', accentColor: '#d9eeff', scale: 1.24, favoriteGiftId: 'ca_nho', dislikedGiftId: 'hoa_dao', specialAnim: 'wing_flutter', petGiftMessage: 'Cá Đuối Ánh Trăng lượn vòng êm đềm quanh bạn.' },
  { id: 'cr-duck-golden', name: 'Vịt Uyên Ương Vàng', habitat: 'water', title: 'Đôi bạn bến đền', description: 'Luôn bơi sát cạnh nhau qua mọi con sóng.', x: -38, z: -96, y: 0.0, primaryColor: '#e8b658', accentColor: '#4e8a7c', scale: 0.86, favoriteGiftId: 'hat_sen', dislikedGiftId: 'cacao_am', specialAnim: 'heart_dance', petGiftMessage: 'Đôi vịt cọ đầu chúc hai bạn mãi gắn bó.' },
  { id: 'cr-jelly-mint', name: 'Sứa Ngọc Bích', habitat: 'water', title: 'Hạt ngọc phát quang', description: 'Tỏa ánh xanh ngọc mát lành vùng biển đêm.', x: 42, z: -136, y: -0.55, primaryColor: '#7ce8d0', accentColor: '#e0fff8', scale: 0.98, favoriteGiftId: 'so_ngoc', dislikedGiftId: 'mat_ong', specialAnim: 'bubble_kiss', petGiftMessage: 'Sứa Ngọc Bích nhấp nháy theo nhịp tim bạn.' },
  { id: 'cr-starfish-lavender', name: 'Sao Biển Oải Hương', habitat: 'water', title: 'Bông hoa đáy cát', description: 'Sắc tím pastel hòa quyện cùng sóng hoàng hôn.', x: 66, z: 62, y: -0.68, primaryColor: '#c4a2f0', accentColor: '#fff0f8', scale: 0.9, favoriteGiftId: 'so_ngoc', dislikedGiftId: 'cacao_am', specialAnim: 'heart_dance', petGiftMessage: 'Sao Biển Oải Hương tỏa ánh sáng dịu mắt.' },
  { id: 'cr-clownfish-pair', name: 'Cá Hề Song Đôi', habitat: 'water', title: 'Vũ công rặng san hô', description: 'Sọc cam trắng tinh nghịch nấp trong hải quỳ.', x: -58, z: 126, y: -0.45, primaryColor: '#f58c54', accentColor: '#fffdf7', scale: 0.84, favoriteGiftId: 'hat_sen', dislikedGiftId: 'cacao_am', specialAnim: 'twirl_leap', petGiftMessage: 'Đôi cá hề quấn quýt lượn quanh ngón tay bạn.' },

  // +16 ADDITIONAL SKY CREATURES (total 26 sky)
  { id: 'cr-butterfly-rose', name: 'Bướm Hồng Anh Đào', habitat: 'sky', title: 'Cánh hoa biết bay', description: 'Dập dờn từng đàn trên mặt hồ nắng sớm.', x: -16, z: 18, y: 2.6, primaryColor: '#f7a2c0', accentColor: '#fff0f5', scale: 0.86, favoriteGiftId: 'mat_ong', dislikedGiftId: 'ca_nho', specialAnim: 'wing_flutter', petGiftMessage: 'Bướm Hồng đậu nhẹ trên vai bạn một nhịp tim.' },
  { id: 'cr-butterfly-gold', name: 'Bướm Vàng Nắng Chiều', habitat: 'sky', title: 'Vũ điệu mật ngọt', description: 'Lấp lánh bụi phấn vàng giữa vườn hoa.', x: 24, z: -16, y: 2.9, primaryColor: '#f7d46c', accentColor: '#fff7d6', scale: 0.84, favoriteGiftId: 'mat_ong', dislikedGiftId: 'ca_nho', specialAnim: 'wing_flutter', petGiftMessage: 'Bướm Vàng xoay vòng rải ánh nắng quanh thuyền.' },
  { id: 'cr-crane-gold', name: 'Hạc Vàng Phúc Lộc', habitat: 'sky', title: 'Cánh hạc hoàng hôn', description: 'Sải cánh dài bay vút qua đỉnh hải đăng.', x: 88, z: 14, y: 7.4, primaryColor: '#f9e29c', accentColor: '#d97652', scale: 1.08, favoriteGiftId: 'hat_sen', dislikedGiftId: 'mat_ong', specialAnim: 'wing_flutter', petGiftMessage: 'Hạc Vàng liệng ngang thả chiếc lông ánh kim.' },
  { id: 'cr-dove-pearl', name: 'Bồ Câu Ngọc Bích', habitat: 'sky', title: 'Sứ giả bình yên', description: 'Ôm cành ô liu nhỏ lướt qua vòm cầu đá.', x: 14, z: 28, y: 5.4, primaryColor: '#f4f8fc', accentColor: '#8ad9c8', scale: 0.94, favoriteGiftId: 'hat_sen', dislikedGiftId: 'ca_nho', specialAnim: 'wing_flutter', petGiftMessage: 'Bồ Câu gù nhẹ lời chúc bình an đôi lứa.' },
  { id: 'cr-firefly-sakura', name: 'Đom Đóm Phấn Hồng', habitat: 'sky', title: 'Tia sáng mộng mơ', description: 'Lập lòe dịu dàng khắp vịnh hoa đào.', x: -78, z: -22, y: 2.8, primaryColor: '#ffb8d4', accentColor: '#ffe8f2', scale: 0.86, favoriteGiftId: 'mat_ong', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Đom Đóm Phấn Hồng tụ lại thành vầng sáng tim.' },
  { id: 'cr-firefly-aqua', name: 'Đom Đóm Xanh Ngọc', habitat: 'sky', title: 'Ngôi sao bay thấp', description: 'Nhấp nháy đồng điệu với sóng biển đêm.', x: 38, z: 96, y: 3.1, primaryColor: '#94f5ea', accentColor: '#e0fffb', scale: 0.88, favoriteGiftId: 'mat_ong', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Đom Đóm Xanh Ngọc quấn quanh mái chèo lung linh.' },
  { id: 'cr-dragonfly-ruby', name: 'Chuồn Chuồn Hồng Ngọc', habitat: 'sky', title: 'Ngọc nhỏ trên sóng', description: 'Chao liệng thanh thoát quanh đám hoa sen.', x: -34, z: 54, y: 2.4, primaryColor: '#f0788c', accentColor: '#ffe2e8', scale: 0.84, favoriteGiftId: 'mat_ong', dislikedGiftId: 'so_ngoc', specialAnim: 'wing_flutter', petGiftMessage: 'Chuồn Chuồn khẽ chạm mặt nước tạo gợn sáng.' },
  { id: 'cr-dragonfly-mint', name: 'Chuồn Chuồn Bạc Hà', habitat: 'sky', title: 'Cánh gió mùa hạ', description: 'Bay nhanh nhưng luôn ngoái lại nhìn hai bạn.', x: 56, z: -58, y: 2.6, primaryColor: '#7be0c4', accentColor: '#e6fff8', scale: 0.82, favoriteGiftId: 'mat_ong', dislikedGiftId: 'so_ngoc', specialAnim: 'wing_flutter', petGiftMessage: 'Chuồn Chuồn Bạc Hà dừng trên mũi thuyền chào.' },
  { id: 'cr-swallow-dawn', name: 'Chim Én Ánh Bình Minh', habitat: 'sky', title: 'Nhịp cánh tự do', description: 'Đuôi én lướt gió qua rừng lá phong bắc.', x: -46, z: -108, y: 6.4, primaryColor: '#4e6896', accentColor: '#f7c8a8', scale: 0.9, favoriteGiftId: 'hoa_dao', dislikedGiftId: 'so_ngoc', specialAnim: 'wing_flutter', petGiftMessage: 'Chim Én hót líu lo báo tin ngày tươi đẹp.' },
  { id: 'cr-owl-moon', name: 'Cú Mèo Trăng Bạc', habitat: 'sky', title: 'Thủ thư trời đêm', description: 'Đậu trên đỉnh vòm đền giữ yên bình cho vịnh.', x: -8, z: -146, y: 7.2, primaryColor: '#d9dfe8', accentColor: '#f7d88b', scale: 0.96, favoriteGiftId: 'ca_nho', dislikedGiftId: 'hoa_dao', specialAnim: 'twirl_leap', petGiftMessage: 'Cú Mèo chớp mắt tròn xoe gửi lời chúc ngủ ngon.' },
  { id: 'cr-kingfisher-sky', name: 'Bói Cá Thiên Thanh', habitat: 'sky', title: 'Sắc xanh giữa vịnh', description: 'Đôi cánh xanh thẳm phản chiếu bầu trời rộng.', x: -64, z: 32, y: 3.8, primaryColor: '#58b8f0', accentColor: '#f7d478', scale: 0.86, favoriteGiftId: 'ca_nho', dislikedGiftId: 'hoa_dao', specialAnim: 'wing_flutter', petGiftMessage: 'Bói Cá Thiên Thanh lượn vòng tròn chào đón.' },
  { id: 'cr-butterfly-sky', name: 'Bướm Xanh Cực Quang', habitat: 'sky', title: 'Ánh sao lạc bước', description: 'Bay cao giữa màn sương tím nhạt buổi chiều.', x: 98, z: -64, y: 4.1, primaryColor: '#8ad4f5', accentColor: '#f0e2ff', scale: 0.92, favoriteGiftId: 'mat_ong', dislikedGiftId: 'ca_nho', specialAnim: 'wing_flutter', petGiftMessage: 'Bướm Cực Quang tỏa vầng sáng pastel mê hoặc.' },
  { id: 'cr-moth-amber', name: 'Bướm Đêm Hổ Phách', habitat: 'sky', title: 'Đèn lồng rừng trúc', description: 'Vỗ cánh chậm rãi quanh những ngọn đèn giấy.', x: 74, z: -84, y: 4.4, primaryColor: '#f5be78', accentColor: '#fff2cc', scale: 0.94, favoriteGiftId: 'hoa_dao', dislikedGiftId: 'ca_nho', specialAnim: 'wing_flutter', petGiftMessage: 'Bướm Đêm Hổ Phách mang hương trà sen dịu nhẹ.' },
  { id: 'cr-phoenix-rose', name: 'Loan Điểu Hồng Ngọc', habitat: 'sky', title: 'Vũ nữ chân mây', description: 'Chao liệng trên đỉnh thác sương phía nam.', x: -20, z: 128, y: 8.6, primaryColor: '#f27c9c', accentColor: '#ffe8a8', scale: 1.1, favoriteGiftId: 'chuong_nho', dislikedGiftId: 'ca_nho', specialAnim: 'heart_dance', petGiftMessage: 'Loan Điểu thả mưa bụi ánh hồng tuyệt đẹp.' },
  { id: 'cr-hummingbird-jade', name: 'Chim Ruồi Lục Bảo', habitat: 'sky', title: 'Viên ngọc vỗ cánh', description: 'Bay đứng yên trước hoa anh đào hút mật.', x: -102, z: -56, y: 3.3, primaryColor: '#56c9a4', accentColor: '#f28fa8', scale: 0.78, favoriteGiftId: 'mat_ong', dislikedGiftId: 'ca_nho', specialAnim: 'wing_flutter', petGiftMessage: 'Chim Ruồi nhảy múa quanh lọn tóc của bạn.' },
  { id: 'cr-robin-dawn', name: 'Oanh Cổ Đỏ Hoàng Hôn', habitat: 'sky', title: 'Ca sĩ ban chiều', description: 'Tiếng hót ngọt lịm hòa cùng nhịp chèo chậm.', x: 42, z: 4, y: 4.8, primaryColor: '#e87866', accentColor: '#f7ece0', scale: 0.86, favoriteGiftId: 'hoa_dao', dislikedGiftId: 'so_ngoc', specialAnim: 'wing_flutter', petGiftMessage: 'Oanh Cổ Đỏ ngân nga một khúc tình ca ngắn.' },
];

export function getNearestRegion(x: number, z: number): WorldRegion {
  let best = WORLD_REGIONS[0];
  let bestDist = Infinity;
  for (const r of WORLD_REGIONS) {
    const d = Math.hypot(x - r.x, z - r.z);
    if (d < bestDist) {
      bestDist = d;
      best = r;
    }
  }
  return best;
}

export function createInitialCreatureBonds(): Record<string, CreatureBondState> {
  const out: Record<string, CreatureBondState> = {};
  for (const c of LOVE_CREATURES) {
    out[c.id] = {
      creatureId: c.id,
      affinity: 10,
      fedCount: 0,
      petCount: 0,
      unlockedAnim: false,
      isCompanion: false,
      lastGiftAt: 0,
    };
  }
  return out;
}

export function interactCreature(
  bond: CreatureBondState,
  creature: LoveCreatureDef,
  action: 'pet' | 'feed',
  giftId?: string,
  nowMs: number = Date.now(),
): {
  nextBond: CreatureBondState;
  affinityDelta: number;
  harmonyBonus: number;
  message: string;
  reactionKind: 'love' | 'happy' | 'dislike';
} {
  if (action === 'pet') {
    const nextAffinity = Math.min(100, bond.affinity + 12);
    const unlockedAnim = bond.unlockedAnim || nextAffinity >= 40;
    const bonusGift = nextAffinity >= 60 && nowMs - bond.lastGiftAt > 25000;
    return {
      nextBond: {
        ...bond,
        affinity: nextAffinity,
        petCount: bond.petCount + 1,
        unlockedAnim,
        lastGiftAt: bonusGift ? nowMs : bond.lastGiftAt,
      },
      affinityDelta: 12,
      harmonyBonus: bonusGift ? 45 : 20,
      message: bonusGift
        ? creature.petGiftMessage
        : `${creature.name} dụi đầu thích thú khi được bạn vuốt ve! (+12 Thân thiết)`,
      reactionKind: 'love',
    };
  }

  // Feed / gift
  const isFav = giftId === creature.favoriteGiftId;
  const isDisliked = giftId === creature.dislikedGiftId;
  const affinityDelta = isFav ? 25 : isDisliked ? 0 : 14;
  const nextAffinity = Math.min(100, bond.affinity + affinityDelta);
  const unlockedAnim = bond.unlockedAnim || nextAffinity >= 40;

  if (isDisliked) {
    return {
      nextBond: { ...bond, fedCount: bond.fedCount + 1 },
      affinityDelta: 0,
      harmonyBonus: 5,
      message: `${creature.name} khẽ lắc đầu vì không hợp món này, nhưng vẫn quý tấm lòng của bạn!`,
      reactionKind: 'dislike',
    };
  }

  return {
    nextBond: {
      ...bond,
      affinity: nextAffinity,
      fedCount: bond.fedCount + 1,
      unlockedAnim,
    },
    affinityDelta,
    harmonyBonus: isFav ? 55 : 25,
    message: isFav
      ? `${creature.name} reo vui tột độ với món khoái khẩu! (+25 Thân thiết)`
      : `${creature.name} ăn ngon lành và vẫy chào hai bạn! (+14 Thân thiết)`,
    reactionKind: isFav ? 'love' : 'happy',
  };
}

// ============================================================================
// 5 LIVING NPCS (MEMORY, PERSONALITY, DREAMS, CO-OP & ZERO-PENALTY ROMANCE)
// ============================================================================

export interface NpcDef {
  id: string;
  name: string;
  roleTitle: string;
  personality: string;
  dream: string;
  coopTaskLabel: string;
  coopReward: number;
  x: number;
  z: number;
  y: number;
  colorPrimary: string;
  colorAccent: string;
  favoriteGiftId: string;
  dislikedGiftId: string;
  greetings: string[];
}

export const LAKE_NPCS: NpcDef[] = [
  {
    id: 'npc-ong-binh',
    name: 'Lão Ngư Ông Bình',
    roleTitle: 'Người giữ bến câu Đông',
    personality: 'Hiền hậu, hài hước và am hiểu từng luồng cá dưới vịnh.',
    dream: 'Mong một ngày nhìn thấy đôi uyên ương câu được Cá Rồng Hoàng Kim.',
    coopTaskLabel: 'Cùng Ông Bình thả thính gọi đàn cá quanh bến',
    coopReward: 95,
    x: 36,
    z: 18,
    y: 0.45,
    colorPrimary: '#6b7d8e',
    colorAccent: '#e2a858',
    favoriteGiftId: 'cacao_am',
    dislikedGiftId: 'hoa_dao',
    greetings: [
      'Gió hôm nay nhẹ lắm, đúng độ cá lớn thích ngoi lên đùa bóng nước đấy.',
      'Hai bạn chèo nhịp nhàng thật, nhìn mặt hồ mà nhớ thuở trẻ của ta quá!',
    ],
  },
  {
    id: 'npc-co-lien',
    name: 'Cô Trà Sư Liên',
    roleTitle: 'Chủ trà thất Rừng Trúc',
    personality: 'Tỉ mỉ, dịu dàng, yêu hương sen sớm và những câu chuyện tình.',
    dream: 'Sáng tạo tách Trà Sen Hoàng Hôn gắn kết trọn đời cho các cặp đôi.',
    coopTaskLabel: 'Phụ Cô Liên ướp hương sen & pha ấm trà đôi',
    coopReward: 100,
    x: 68,
    z: -66,
    y: 0.55,
    colorPrimary: '#5d8a78',
    colorAccent: '#f4d9b8',
    favoriteGiftId: 'hat_sen',
    dislikedGiftId: 'ca_nho',
    greetings: [
      'Trà mới hãm còn nóng lắm, hai bạn ghé ngồi nhâm nhi cho lại sức nhé.',
      'Tâm tĩnh thì mặt hồ cũng trong như ngọc, tình cảm vì thế mà bền sâu.',
    ],
  },
  {
    id: 'npc-nhac-phong',
    name: 'Nhạc Công Phong',
    roleTitle: 'Nghệ sĩ đàn tì bà Cầu Vòm Đá',
    personality: 'Lãng mạn, mộng mơ, hay lắng nghe âm vang gió và sóng.',
    dream: 'Hoàn thành bản hợp tấu "Hoàng Hôn Đôi" lấy cảm hứng từ hành trình của bạn.',
    coopTaskLabel: 'Hòa tấu nhịp chèo & thỉnh chuông ngân với Phong',
    coopReward: 110,
    x: -28,
    z: -16,
    y: 0.45,
    colorPrimary: '#7d5b8c',
    colorAccent: '#f2c179',
    favoriteGiftId: 'chuong_nho',
    dislikedGiftId: 'ca_nho',
    greetings: [
      'Mỗi nhịp mái chèo của hai bạn chạm nước nghe chẳng khác gì phách đàn!',
      'Nếu tối nay rảnh, hãy chèo qua vùng Biển Đêm Phát Sáng cùng nghe khúc nhạc mới nhé.',
    ],
  },
  {
    id: 'npc-minh-nguyet',
    name: 'Thủ Đền Minh Nguyệt',
    roleTitle: 'Người trông Đền Cổ Giữa Hồ',
    personality: 'Trầm tĩnh, ấm áp và cất giữ nhiều truyền thuyết về 10 cổng hoa đăng.',
    dream: 'Thắp sáng đủ 10 ngọn đèn nguyện ước để bảo hộ bình an cho cả vịnh.',
    coopTaskLabel: 'Cùng Minh Nguyệt dâng hoa đăng & lau chuông đồng',
    coopReward: 120,
    x: 4,
    z: -124,
    y: 0.6,
    colorPrimary: '#b84b52',
    colorAccent: '#fae5c8',
    favoriteGiftId: 'hoa_dao',
    dislikedGiftId: 'mat_ong',
    greetings: [
      'Ánh đèn nguyện ước chỉ thật sự sáng khi hai trái tim cùng hướng về một phía.',
      'Hãy nhớ giữ gìn thể lực nhé, mệt thì cứ tựa vào nhau ngủ một giấc thật ngon.',
    ],
  },
  {
    id: 'npc-hai-dang',
    name: 'Người Canh Hải Đăng Hải',
    roleTitle: 'Hoa tiêu Mũi Hải Đăng Đông',
    personality: 'Phóng khoáng, nhiệt tình, thích những chuyến hải trình đêm sao.',
    dream: 'Dẫn đường cho mọi đôi thuyền chạm tới rạn san hô phát sáng phía đông nam.',
    coopTaskLabel: 'Hiệu chỉnh kính thiên văn hải đăng cùng Hải',
    coopReward: 105,
    x: 112,
    z: -24,
    y: 0.5,
    colorPrimary: '#3f5f82',
    colorAccent: '#ffd17a',
    favoriteGiftId: 'so_ngoc',
    dislikedGiftId: 'banh_ngot',
    greetings: [
      'Đèn hải đăng đã bật rồi! Bất cứ lúc nào muốn ra biển đêm phát sáng cứ gọi mình.',
      'Nước sâu khu này nhiều loài sinh vật kỳ thú lắm, thử lặn xuống xem sao!',
    ],
  },
];

export function createInitialNpcStates(): Record<string, NpcState> {
  const out: Record<string, NpcState> = {};
  for (const npc of LAKE_NPCS) {
    out[npc.id] = {
      npcId: npc.id,
      affinity: 15,
      talkedCount: 0,
      invited: false,
      coopCompleted: false,
      goalProgress: 20,
      memories: [],
      pendingPrompt: null,
    };
  }
  return out;
}

export function talkToNpc(
  state: NpcState,
  npc: NpcDef,
  ctx: {
    moodId: TimeMoodId;
    seasonId: SeasonId;
    stamina: number;
    fishCount: number;
    visitedCount: number;
  },
): {
  nextState: NpcState;
  reply: string;
  harmonyBonus: number;
} {
  const nextAffinity = Math.min(100, state.affinity + 10);
  const nextGoal = Math.min(100, state.goalProgress + 12);
  const memories = [...state.memories];

  let contextLine = npc.greetings[state.talkedCount % npc.greetings.length];
  let memoryNote = '';
  if (ctx.stamina < 35) {
    contextLine = `${npc.name} để ý bạn hơi thấm mệt rồi: "Hai bạn nghỉ ngơi một chút cho hồi thể lực nhé!"`;
    memoryNote = 'Đã khuyên bạn nghỉ ngơi hồi thể lực';
  } else if (ctx.fishCount >= 5 && !memories.includes('Khen tài câu cá')) {
    contextLine = `Nghe nói hai bạn đã câu được ${ctx.fishCount} chú cá đẹp tuyệt! Đúng là có duyên với vịnh nước này.`;
    memoryNote = 'Khen tài câu cá';
  } else if (ctx.visitedCount >= 10 && !memories.includes('Nhớ hành trình check-in')) {
    contextLine = `Đã ghé tận ${ctx.visitedCount} điểm check-in rồi sao? Kỷ niệm của hai bạn dày thêm từng ngày đấy.`;
    memoryNote = 'Nhớ hành trình check-in';
  } else if (ctx.moodId === 'night') {
    contextLine = `Đêm xuống dịu quá phải không? Mặt biển phát sáng trông như dải ngân hà dưới chân thuyền.`;
    memoryNote = `Trò chuyện đêm mùa ${ctx.seasonId}`;
  }

  if (memoryNote && !memories.includes(memoryNote)) {
    memories.push(memoryNote);
  }

  // Bidirectional affection: at higher affinity, NPC can warmly ask for hug/kiss (can decline penalty-free!)
  let pendingPrompt: 'hug' | 'kiss' | null = state.pendingPrompt;
  if (!pendingPrompt && nextAffinity >= 65) {
    pendingPrompt = 'kiss';
  } else if (!pendingPrompt && nextAffinity >= 35) {
    pendingPrompt = 'hug';
  }

  return {
    nextState: {
      ...state,
      affinity: nextAffinity,
      talkedCount: state.talkedCount + 1,
      goalProgress: nextGoal,
      memories: memories.slice(-6),
      pendingPrompt,
    },
    reply: contextLine,
    harmonyBonus: 25,
  };
}

export function giveGiftToNpc(
  state: NpcState,
  npc: NpcDef,
  giftId: string,
): {
  nextState: NpcState;
  reply: string;
  affinityDelta: number;
  harmonyBonus: number;
} {
  const gift = GIFT_ITEMS.find((g) => g.id === giftId);
  const giftName = gift?.name ?? 'món quà nhỏ';
  if (giftId === npc.favoriteGiftId) {
    const nextAffinity = Math.min(100, state.affinity + 22);
    const nextGoal = Math.min(100, state.goalProgress + 18);
    const memories = [...state.memories, `Rất thích món ${giftName}`].slice(-6);
    return {
      nextState: { ...state, affinity: nextAffinity, goalProgress: nextGoal, memories },
      reply: `${npc.name} mỉm cười rạng rỡ: "Ôi đúng ${giftName} mình thích nhất! Cảm ơn hai bạn nhiều lắm."`,
      affinityDelta: 22,
      harmonyBonus: 65,
    };
  }
  if (giftId === npc.dislikedGiftId) {
    return {
      nextState: state,
      reply: `${npc.name} nhẹ nhàng nói: "Món này hơi lạ với mình, nhưng mình trân trọng tấm lòng của bạn!"`,
      affinityDelta: 0,
      harmonyBonus: 10,
    };
  }
  const nextAffinity = Math.min(100, state.affinity + 12);
  return {
    nextState: {
      ...state,
      affinity: nextAffinity,
      goalProgress: Math.min(100, state.goalProgress + 8),
      memories: [...state.memories, `Đã tặng ${giftName}`].slice(-6),
    },
    reply: `${npc.name} nhận ${giftName} đầy trân quý: "Thật ấm lòng khi có bạn ghé thăm!"`,
    affinityDelta: 12,
    harmonyBonus: 35,
  };
}

export function respondToNpcRomanticPrompt(
  state: NpcState,
  npc: NpcDef,
  accept: boolean,
): {
  nextState: NpcState;
  affinityDelta: number;
  harmonyBonus: number;
  reply: string;
} {
  const kindLabel = state.pendingPrompt === 'kiss' ? 'nụ hôn gió dịu dàng' : 'cái ôm ấm áp';
  if (!accept) {
    // STRICT GUARANTEE: declining NEVER deducts affinity or points!
    return {
      nextState: {
        ...state,
        pendingPrompt: null,
      },
      affinityDelta: 0,
      harmonyBonus: 0,
      reply: `${npc.name} mỉm cười tôn trọng: "Không sao cả, mình vẫn luôn trân trọng từng khoảnh khắc bình yên bên hai bạn."`,
    };
  }
  const nextAffinity = Math.min(100, state.affinity + 14);
  return {
    nextState: {
      ...state,
      affinity: nextAffinity,
      goalProgress: Math.min(100, state.goalProgress + 10),
      pendingPrompt: null,
      memories: [...state.memories, `Đã chia sẻ ${kindLabel}`].slice(-6),
    },
    affinityDelta: 14,
    harmonyBonus: 60,
    reply: `${npc.name} hạnh phúc đón nhận ${kindLabel}: "Cảm ơn vì sự ấm áp thật lòng này!"`,
  };
}

// ============================================================================
// SEASONAL FESTIVALS, ROMANTIC CRUISES & MINIGAME SLALOM BUOYS
// ============================================================================

export interface SeasonFestivalDef {
  id: SeasonId;
  name: string;
  festivalTitle: string;
  description: string;
  accentColor: string;
  particleLabel: string;
  preferredMood: TimeMoodId;
}

export const SEASON_FESTIVALS: SeasonFestivalDef[] = [
  {
    id: 'spring',
    name: 'Mùa Xuân',
    festivalTitle: 'Lễ Hội Hoa Anh Đào',
    description: 'Cánh hoa đào bay rợp vịnh nước cùng gió xuân êm dịu.',
    accentColor: '#f5a8c0',
    particleLabel: 'Mưa cánh hoa đào',
    preferredMood: 'sunset',
  },
  {
    id: 'summer',
    name: 'Mùa Hạ',
    festivalTitle: 'Đêm Hoa Đăng Rực Rỡ',
    description: 'Đom đóm vàng rực sáng cả mặt hồ cùng hương sen thanh mát.',
    accentColor: '#ffd470',
    particleLabel: 'Đom đóm mùa hạ',
    preferredMood: 'twilight',
  },
  {
    id: 'autumn',
    name: 'Mùa Thu',
    festivalTitle: 'Tết Trung Thu Lá Đỏ',
    description: 'Ánh trăng vàng ấm quyện sắc lá phong rơi lững lờ.',
    accentColor: '#f09458',
    particleLabel: 'Lá phong thu đỏ',
    preferredMood: 'sunset',
  },
  {
    id: 'winter',
    name: 'Mùa Đông',
    festivalTitle: 'Đêm Tuyết Ngân Hà',
    description: 'Bông tuyết mịn lấp lánh rơi trên mặt biển đêm phát sáng.',
    accentColor: '#a6e4ff',
    particleLabel: 'Tuyết bạc ngân hà',
    preferredMood: 'night',
  },
];

export interface RomanticTripDef {
  id: RomanticTripId;
  title: string;
  subtitle: string;
  destination: { x: number; z: number; name: string };
  mood: TimeMoodId;
  bioluminescence: number;
  exclusiveInteractions: { id: CoupleActivityKind; label: string }[];
  rewardPoints: number;
}

export const ROMANTIC_TRIPS: RomanticTripDef[] = [
  {
    id: 'sunset_cove',
    title: 'Chuyến Thuyền Đảo Hoàng Hôn',
    subtitle: 'Lướt qua Vịnh Hoa Đào tới Đảo Đèn Đom Đóm ngắm ráng chiều vàng hồng.',
    destination: { x: -102, z: 10, name: 'Hầm Hoa Tử Đằng & Đảo Hoàng Hôn' },
    mood: 'sunset',
    bioluminescence: 0.0,
    exclusiveInteractions: [
      { id: 'hold_hands', label: 'Tựa vai ngắm hoàng hôn' },
      { id: 'tea_toast', label: 'Nâng chén trà sen đôi' },
      { id: 'polaroid', label: 'Chụp bưu thiếp hoàng hôn' },
    ],
    rewardPoints: 140,
  },
  {
    id: 'bioluminescent_sea',
    title: 'Chuyến Biển Đêm Phát Sáng',
    subtitle: 'Nước biển phát quang xanh ngọc lung linh dưới mái chèo & bầu trời ngàn sao.',
    destination: { x: 112, z: 48, name: 'Rạn San Hô Phát Sáng Hải Đăng' },
    mood: 'night',
    bioluminescence: 1.0,
    exclusiveInteractions: [
      { id: 'stargaze', label: 'Ngắm mưa sao băng đôi' },
      { id: 'hold_hands', label: 'Tựa sát trò chuyện đêm' },
      { id: 'feed_fish', label: 'Gọi đàn cá phát sáng' },
    ],
    rewardPoints: 180,
  },
];

export interface SlalomBuoyDef {
  id: string;
  index: number;
  x: number;
  z: number;
  radius: number;
}

export const SLALOM_BUOYS: SlalomBuoyDef[] = [
  { id: 'sl-1', index: 1, x: -10, z: -6, radius: 7.5 },
  { id: 'sl-2', index: 2, x: 14, z: -26, radius: 7.5 },
  { id: 'sl-3', index: 3, x: -16, z: -48, radius: 7.5 },
  { id: 'sl-4', index: 4, x: 12, z: -72, radius: 7.5 },
  { id: 'sl-5', index: 5, x: 42, z: -54, radius: 7.5 },
  { id: 'sl-6', index: 6, x: 52, z: -22, radius: 7.5 },
  { id: 'sl-7', index: 7, x: 26, z: 4, radius: 7.5 },
  { id: 'sl-8', index: 8, x: 0, z: 14, radius: 8.5 },
];

// ============================================================================
// SMART CONTEXT ACTION RESOLVER
// ============================================================================

export function computeSmartContextAction(params: {
  mode: TraversalMode;
  playerX: number;
  playerY: number;
  playerZ: number;
  boatX: number;
  boatZ: number;
  visitedCheckIns: string[];
}): SmartContextAction {
  const { mode, playerX, playerZ, boatX, boatZ, visitedCheckIns } = params;
  const distToBoat = Math.hypot(playerX - boatX, playerZ - boatZ);

  // 1. Check nearby NPC within 8.5m
  let nearestNpc: NpcDef | null = null;
  let bestNpcD = 8.5;
  for (const npc of LAKE_NPCS) {
    const d = Math.hypot(playerX - npc.x, playerZ - npc.z);
    if (d < bestNpcD) {
      bestNpcD = d;
      nearestNpc = npc;
    }
  }
  if (nearestNpc) {
    return {
      kind: 'talk_npc',
      label: `Trò chuyện · ${nearestNpc.name}`,
      targetId: nearestNpc.id,
      targetName: nearestNpc.name,
    };
  }

  // 2. Check nearby Check-in Spot (unvisited)
  const checkIn = findNearbyCheckIn(playerX, playerZ);
  if (checkIn && !visitedCheckIns.includes(checkIn.spot.id)) {
    return {
      kind: 'checkin',
      label: `Check-in · ${checkIn.spot.name}`,
      targetId: checkIn.spot.id,
      targetName: checkIn.spot.name,
    };
  }

  // 3. Check nearby Love Creature within 8.0m
  let nearestCreature: LoveCreatureDef | null = null;
  let bestCreatureD = 8.0;
  for (const cr of LOVE_CREATURES) {
    const d = Math.hypot(playerX - cr.x, playerZ - cr.z);
    if (d < bestCreatureD) {
      bestCreatureD = d;
      nearestCreature = cr;
    }
  }
  if (nearestCreature) {
    return {
      kind: 'pet_creature',
      label: `Vuốt ve · ${nearestCreature.name}`,
      targetId: nearestCreature.id,
      targetName: nearestCreature.name,
    };
  }

  // 4. Traversal-contextual action
  if (mode === 'boat') {
    const floorNearBoat = islandWalkHeightAt(boatX, boatZ);
    return floorNearBoat > -0.15
      ? { kind: 'disembark', label: 'Bước lên bờ đảo' }
      : { kind: 'swim', label: 'Xuống nước bơi' };
  }
  if (distToBoat < 6.5) {
    return { kind: 'board_boat', label: 'Lên lại thuyền' };
  }
  if (mode === 'swim') {
    const bedY = lakebedHeightAt(playerX, playerZ);
    if (bedY < -0.95) {
      return { kind: 'dive', label: 'Lặn xuống đáy hồ' };
    }
    return { kind: 'board_boat', label: 'Bơi về thuyền' };
  }
  if (mode === 'dive') {
    return { kind: 'surface', label: 'Trồi lên mặt nước' };
  }

  return { kind: 'sleep', label: 'Ngồi nghỉ hồi sức' };
}

