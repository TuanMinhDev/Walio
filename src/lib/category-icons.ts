/**
 * Bộ hình dán (Fluent Emoji 3D) cho danh mục và cho từng giao dịch. Hình nằm ở public/stickers/<tên>.webp.
 * Mỗi hình: [nhãn, ...từ khóa]. Nhãn để người dùng tìm và để AI hiểu hình đó là gì; từ khóa (viết thường)
 * để tự chọn hình theo ghi chú, xem suggestIcon. Thêm hình mới thì thêm cả màu ở category-colors.ts.
 */
const GROUPS = [
  { name: "Ăn uống", icons: {
    utensils: ["Ăn uống", "ăn uống", "ăn trưa", "ăn tối", "ăn cơm", "ăn"],
    rice: ["Cơm", "cơm", "cơm tấm", "cơm trưa", "cơm tối", "cơm văn phòng", "cơm gà"],
    noodles: ["Phở, bún, mì", "phở", "bún", "mì", "mỳ", "hủ tiếu", "hủ tíu", "miến", "bún bò", "bún chả", "bún riêu", "cháo", "mì cay", "mì tôm"],
    hotpot: ["Lẩu", "lẩu", "lẩu nướng", "haidilao", "manwah", "kichi"],
    bento: ["Cơm hộp", "cơm hộp", "cơm hộp văn phòng"],
    curry: ["Cơm cà ri", "cà ri", "cari"],
    "rice-ball": ["Cơm nắm", "cơm nắm", "onigiri", "xôi"],
    restaurant: ["Nhà hàng", "nhà hàng", "quán ăn", "buffet", "đi ăn", "ăn ngoài", "ăn nhà hàng"],
    baguette: ["Bánh mì", "bánh mì", "bánh mỳ", "ăn sáng", "bữa sáng"],
    bread: ["Bánh mì gối", "bánh mì gối", "bánh mì sandwich", "tiệm bánh"],
    sandwich: ["Bánh kẹp", "bánh kẹp", "sandwich"],
    burger: ["Burger", "burger", "hamburger", "mcdonald", "mcdonalds", "lotteria", "burger king"],
    pizza: ["Pizza", "pizza", "pizza hut", "domino"],
    fries: ["Khoai chiên", "khoai chiên", "khoai tây chiên"],
    hotdog: ["Xúc xích", "xúc xích", "hotdog", "hot dog"],
    chicken: ["Gà rán", "gà", "gà rán", "gà nướng", "kfc", "jollibee", "texas"],
    meat: ["Thịt", "thịt", "thịt heo", "thịt bò", "thịt lợn", "bò"],
    bbq: ["Đồ nướng", "đồ nướng", "nướng", "bbq", "thịt nướng", "sườn nướng"],
    fish: ["Cá", "cá", "cá kho", "cá chiên"],
    shrimp: ["Tôm", "tôm", "hải sản"],
    crab: ["Cua, ghẹ", "cua", "ghẹ", "ốc", "hàu"],
    egg: ["Trứng", "trứng", "trứng gà", "trứng vịt"],
    sushi: ["Sushi", "sushi", "sashimi", "đồ nhật"],
    dumpling: ["Há cảo, bánh bao", "há cảo", "bánh bao", "dimsum", "dim sum", "sủi cảo"],
    spaghetti: ["Mì Ý", "mì ý", "mỳ ý", "spaghetti", "pasta"],
    vegetable: ["Rau", "rau", "rau củ", "salad"],
    carrot: ["Củ quả", "củ quả", "cà rốt", "khoai"],
    oden: ["Ăn vặt", "ăn vặt", "xiên que", "xiên", "bánh tráng", "đồ ăn vặt", "snack"],
    cart: ["Đi chợ, siêu thị", "đi chợ", "chợ", "siêu thị", "coop", "co op", "winmart", "bách hóa xanh", "big c", "go", "lotte mart", "aeon", "mua đồ ăn"],
  } },
  { name: "Đồ uống", icons: {
    coffee: ["Cà phê", "cà phê", "cafe", "café", "cafê", "coffee", "cf", "highlands", "starbucks", "trung nguyên", "cộng cà phê"],
    "bubble-tea": ["Trà sữa", "trà sữa", "milk tea", "gong cha", "tocotoco", "koi thé", "mixue", "phê la"],
    tea: ["Trà", "trà", "trà đá", "trà chanh", "trà đào", "nước chè", "chè"],
    teapot: ["Ấm trà", "ấm trà", "trà đạo"],
    "beverage-box": ["Nước ép, sinh tố", "nước ép", "sinh tố", "nước cam", "nước mía"],
    "cup-straw": ["Nước ngọt", "nước ngọt", "coca", "pepsi", "nước suối", "nước uống", "nước giải khát"],
    milk: ["Sữa", "sữa", "sữa tươi", "sữa chua"],
    coconut: ["Dừa", "dừa", "nước dừa"],
    beer: ["Bia", "bia", "beer", "bia hơi"],
    cheers: ["Nhậu", "nhậu", "đi nhậu", "lai rai"],
    wine: ["Rượu vang", "rượu vang", "rượu", "vang"],
    cocktail: ["Cocktail", "cocktail", "bar", "pub"],
    champagne: ["Khai tiệc", "champagne", "sâm panh", "khai trương"],
  } },
  { name: "Bánh, kẹo, trái cây", icons: {
    cake: ["Bánh ngọt", "bánh ngọt", "bánh kem", "tiramisu", "bánh flan"],
    "birthday-cake": ["Bánh sinh nhật", "bánh sinh nhật", "sinh nhật"],
    cupcake: ["Bánh cupcake", "cupcake", "muffin"],
    donut: ["Bánh donut", "donut", "bánh vòng"],
    cookie: ["Bánh quy", "bánh quy", "cookie", "bánh kẹo"],
    "ice-cream": ["Kem", "kem", "kem tươi", "kem ốc quế"],
    candy: ["Kẹo", "kẹo"],
    chocolate: ["Sô-cô-la", "socola", "sô cô la", "chocolate"],
    mooncake: ["Bánh trung thu", "bánh trung thu", "trung thu"],
    apple: ["Trái cây", "trái cây", "hoa quả", "táo"],
    banana: ["Chuối", "chuối"],
    watermelon: ["Dưa hấu", "dưa hấu", "dưa"],
    mango: ["Xoài", "xoài"],
    grapes: ["Nho", "nho"],
    strawberry: ["Dâu", "dâu", "dâu tây"],
  } },
  { name: "Đi lại", icons: {
    bike: ["Xe máy", "xe máy", "xe tay ga", "honda"],
    motorbike: ["Mô tô", "mô tô", "moto", "xe côn tay", "phượt"],
    bicycle: ["Xe đạp", "xe đạp", "đạp xe"],
    car: ["Ô tô", "ô tô", "oto", "xe hơi", "thuê xe"],
    taxi: ["Grab, taxi", "grab", "taxi", "xanh sm", "gojek", "xe ôm", "be car", "be bike"],
    bus: ["Xe buýt", "xe buýt", "xe bus", "bus", "xe khách", "xe đò"],
    train: ["Tàu hỏa", "tàu hỏa", "tàu lửa", "vé tàu"],
    metro: ["Tàu điện", "metro", "tàu điện", "đường sắt trên cao"],
    plane: ["Máy bay", "máy bay", "vé máy bay", "chuyến bay", "vietjet", "vietnam airlines", "bamboo"],
    ship: ["Tàu thủy", "tàu thủy", "tàu biển", "phà", "cano", "du thuyền"],
    fuel: ["Đổ xăng", "xăng", "đổ xăng", "đổ dầu", "đổ xăng xe"],
    parking: ["Gửi xe", "gửi xe", "giữ xe", "đỗ xe", "vé gửi xe", "phí gửi xe"],
    wrench: ["Sửa xe", "sửa xe", "thay nhớt", "bảo dưỡng", "vá xe", "thay lốp", "bảo dưỡng xe"],
    "car-wash": ["Rửa xe", "rửa xe"],
    delivery: ["Giao hàng", "giao hàng", "phí ship", "tiền ship", "ship", "chuyển phát", "ghtk", "giao hàng nhanh"],
    ticket: ["Vé", "vé", "vé số", "vé xe", "phí cầu đường", "bot"],
  } },
  { name: "Nhà cửa", icons: {
    house: ["Nhà cửa", "nhà cửa", "mua nhà"],
    key: ["Tiền thuê nhà", "tiền nhà", "thuê nhà", "tiền phòng", "thuê phòng", "tiền trọ", "phòng trọ"],
    couch: ["Đồ gia dụng", "đồ gia dụng", "nội thất", "sofa", "bàn ghế", "tủ lạnh", "máy giặt"],
    bed: ["Giường, nệm", "giường", "nệm", "chăn ga", "gối"],
    bathtub: ["Nhà tắm", "nhà tắm", "bồn tắm", "sữa tắm", "dầu gội"],
    toilet: ["Vệ sinh", "toilet", "nhà vệ sinh", "bồn cầu", "đồ vệ sinh"],
    broom: ["Dọn dẹp", "dọn dẹp", "dọn nhà", "giúp việc", "lau nhà"],
    basket: ["Giặt đồ", "giặt đồ", "giặt ủi", "giặt là", "bột giặt", "nước xả"],
    soap: ["Xà phòng", "xà phòng", "xà bông"],
    sponge: ["Rửa chén", "rửa chén", "rửa bát", "nước rửa chén"],
    tissue: ["Giấy", "giấy vệ sinh", "khăn giấy", "giấy ăn"],
    toolbox: ["Dụng cụ", "dụng cụ", "đồ nghề", "kim khí"],
    repair: ["Sửa chữa", "sửa nhà", "sửa chữa", "thợ sửa", "sửa điện", "sửa nước", "thợ điện"],
    plant: ["Cây cảnh", "cây cảnh", "chậu cây", "cây"],
    seedling: ["Làm vườn", "làm vườn", "hạt giống", "phân bón"],
    plug: ["Ổ điện", "ổ điện", "dây điện", "bóng đèn", "đồ điện"],
    hotel: ["Khách sạn", "khách sạn", "nhà nghỉ", "homestay", "airbnb", "đặt phòng"],
    office: ["Văn phòng", "văn phòng", "thuê văn phòng", "công ty"],
  } },
  { name: "Hóa đơn", icons: {
    zap: ["Tiền điện", "tiền điện", "điện", "hóa đơn điện", "evn"],
    water: ["Tiền nước", "tiền nước", "hóa đơn nước", "nước sinh hoạt"],
    fire: ["Gas", "gas", "bình gas", "đổi gas"],
    globe: ["Internet", "internet", "wifi", "mạng", "cáp quang", "fpt", "viettel"],
    phone: ["Cước điện thoại", "cước điện thoại", "nạp thẻ", "nạp tiền điện thoại", "sim", "4g", "5g", "data"],
    smartphone: ["Điện thoại", "điện thoại", "iphone", "samsung", "mua điện thoại", "ốp lưng"],
    television: ["Truyền hình", "truyền hình", "tivi", "tv", "netflix", "k+", "fpt play", "youtube premium"],
    antenna: ["Truyền hình cáp", "truyền hình cáp", "cáp", "vtvcab"],
    receipt: ["Hóa đơn", "hóa đơn", "bill", "phí dịch vụ", "phí quản lý"],
  } },
  { name: "Mua sắm", icons: {
    "shopping-bag": ["Mua sắm", "mua sắm", "shopping", "mua đồ"],
    package: ["Mua online", "mua online", "shopee", "lazada", "tiki", "tiktok shop", "đặt hàng", "đơn hàng"],
    shirt: ["Quần áo", "quần áo", "áo", "áo thun", "áo sơ mi", "áo khoác", "uniqlo"],
    dress: ["Váy", "váy", "đầm", "váy đầm"],
    jeans: ["Quần", "quần", "quần jean", "quần bò", "quần tây"],
    shoe: ["Giày", "giày", "giày thể thao", "dép", "sneaker"],
    heels: ["Giày cao gót", "giày cao gót", "cao gót", "guốc"],
    socks: ["Tất", "tất", "vớ", "đồ lót"],
    cap: ["Mũ", "mũ", "nón", "mũ bảo hiểm"],
    handbag: ["Túi xách", "túi xách", "túi", "ví da", "bóp"],
    backpack: ["Ba lô", "ba lô", "balo", "cặp sách", "cặp"],
    glasses: ["Kính", "kính", "kính cận", "mắt kính", "cắt kính"],
    sunglasses: ["Kính râm", "kính râm", "kính mát"],
    watch: ["Đồng hồ", "đồng hồ", "apple watch"],
    gem: ["Trang sức", "trang sức", "vàng", "bạc", "dây chuyền", "bông tai", "pnj"],
    ring: ["Nhẫn, hiếu hỉ", "nhẫn", "hiếu hỉ", "đám hỏi", "ăn hỏi"],
    headphone: ["Đồ điện tử", "tai nghe", "đồ điện tử", "loa", "airpods", "sạc", "cáp sạc"],
    camera: ["Máy ảnh", "máy ảnh", "chụp ảnh", "rửa ảnh", "chụp hình", "studio"],
    laptop: ["Máy tính", "laptop", "máy tính", "macbook", "làm thêm", "freelance"],
  } },
  { name: "Làm đẹp", icons: {
    beauty: ["Mỹ phẩm", "mỹ phẩm", "son", "trang điểm", "makeup", "nước hoa"],
    nail: ["Làm móng", "làm móng", "làm nail", "nail", "sơn móng"],
    barber: ["Cắt tóc", "cắt tóc", "làm tóc", "gội đầu", "nhuộm tóc", "uốn tóc", "barber", "salon"],
    massage: ["Massage, spa", "massage", "mát xa", "spa", "xông hơi"],
    lotion: ["Dưỡng da", "dưỡng da", "kem dưỡng", "sữa rửa mặt", "kem chống nắng", "skincare"],
    toothbrush: ["Bàn chải", "bàn chải", "kem đánh răng"],
  } },
  { name: "Sức khỏe", icons: {
    "heart-pulse": ["Thuốc", "thuốc", "tiệm thuốc", "nhà thuốc", "mua thuốc", "pharmacity", "long châu", "vitamin"],
    hospital: ["Bệnh viện", "bệnh viện", "khám bệnh", "phòng khám", "viện phí", "đi khám"],
    tooth: ["Nha khoa", "nha khoa", "răng", "nha sĩ", "niềng răng", "lấy cao răng", "trám răng"],
    syringe: ["Tiêm", "tiêm", "tiêm phòng", "vắc xin", "vaccine", "xét nghiệm"],
    stethoscope: ["Khám", "khám", "khám sức khỏe", "bác sĩ", "tái khám"],
    thermometer: ["Ốm, sốt", "sốt", "ốm", "cảm cúm", "cảm"],
    bandage: ["Băng", "băng cá nhân", "bông băng", "y tế"],
    ambulance: ["Cấp cứu", "cấp cứu", "xe cấp cứu"],
    shield: ["Bảo hiểm", "bảo hiểm", "bhyt", "bhxh", "bảo hiểm y tế", "bảo hiểm xe"],
  } },
  { name: "Thể thao", icons: {
    gym: ["Tập gym", "gym", "tập gym", "phòng tập", "thể hình", "tập tạ", "pt"],
    running: ["Chạy bộ", "chạy bộ", "marathon", "giày chạy"],
    swimming: ["Bơi", "bơi", "đi bơi", "bể bơi", "hồ bơi"],
    yoga: ["Yoga", "yoga", "thiền", "pilates"],
    soccer: ["Bóng đá", "đá bóng", "bóng đá", "sân bóng", "đá banh", "thể thao"],
    basketball: ["Bóng rổ", "bóng rổ"],
    volleyball: ["Bóng chuyền", "bóng chuyền"],
    badminton: ["Cầu lông", "cầu lông", "đánh cầu", "vợt cầu lông"],
    tennis: ["Tennis", "tennis", "quần vợt", "pickleball"],
    "ping-pong": ["Bóng bàn", "bóng bàn"],
    golf: ["Golf", "golf", "đánh golf"],
    boxing: ["Võ", "võ", "boxing", "học võ", "karate", "taekwondo"],
    bowling: ["Bowling", "bowling"],
    billiards: ["Bida", "bida", "bi a", "billiards", "đánh bida"],
    fishing: ["Câu cá", "câu cá", "đi câu", "đồ câu"],
  } },
  { name: "Giải trí, du lịch", icons: {
    clapperboard: ["Giải trí", "giải trí"],
    popcorn: ["Xem phim", "xem phim", "phim", "rạp phim", "cgv", "lotte cinema", "galaxy", "bắp rang"],
    "movie-camera": ["Quay phim", "quay phim", "máy quay", "quay video"],
    theater: ["Xem kịch", "xem kịch", "kịch", "nhà hát", "múa rối", "hài kịch"],
    tickets: ["Vé vào cửa", "vé vào cửa", "vé tham quan", "vé concert", "vé ca nhạc"],
    music: ["Nhạc", "nhạc", "spotify", "concert", "ca nhạc", "liveshow", "apple music"],
    microphone: ["Karaoke", "karaoke", "hát karaoke", "đi hát"],
    guitar: ["Nhạc cụ", "guitar", "đàn", "học đàn", "nhạc cụ", "piano"],
    game: ["Game", "game", "nạp game", "chơi game", "steam", "playstation"],
    joystick: ["Trò chơi điện tử", "điện tử", "game center", "tiệm net", "net"],
    chess: ["Cờ", "cờ", "cờ vua", "cờ tướng"],
    puzzle: ["Đồ chơi", "đồ chơi", "lego", "xếp hình"],
    party: ["Tiệc tùng", "tiệc", "party", "liên hoan", "tiệc tùng", "tất niên"],
    fireworks: ["Lễ hội", "lễ hội", "pháo hoa", "countdown", "năm mới"],
    "ferris-wheel": ["Khu vui chơi", "khu vui chơi", "công viên", "vinwonders", "sun world", "suối tiên"],
    beach: ["Du lịch", "du lịch", "đi biển", "biển", "nghỉ mát", "resort", "đi chơi"],
    camping: ["Cắm trại", "cắm trại", "picnic", "dã ngoại", "glamping"],
    mountain: ["Leo núi", "leo núi", "trekking", "núi"],
    luggage: ["Hành lý", "hành lý", "vali", "ký gửi"],
    map: ["Du lịch xa", "du lịch nước ngoài", "visa", "hộ chiếu", "tour"],
  } },
  { name: "Học hành, công việc", icons: {
    "graduation-cap": ["Học hành", "học", "khóa học", "học thêm", "lớp học", "học online", "tiếng anh", "ielts"],
    school: ["Học phí", "học phí", "trường", "tiền học", "đóng học"],
    book: ["Sách", "sách", "truyện", "nhà sách", "fahasa"],
    notebook: ["Vở", "vở", "sổ", "văn phòng phẩm"],
    pencil: ["Bút", "bút", "bút chì", "đồ dùng học tập"],
    printer: ["In ấn", "in ấn", "photo", "in tài liệu", "máy in"],
    briefcase: ["Lương", "lương", "tiền lương", "nhận lương"],
    hammer: ["Làm thuê", "làm thuê", "thợ", "công thợ", "tiền công"],
  } },
  { name: "Gia đình, thú cưng", icons: {
    baby: ["Con cái", "bỉm", "tã", "đồ cho bé", "cho con", "đồ trẻ em", "con cái"],
    "baby-bottle": ["Sữa cho bé", "sữa bột", "sữa cho bé", "bình sữa"],
    teddy: ["Gấu bông", "gấu bông", "thú bông"],
    "paw-print": ["Thú cưng", "chó", "cún", "thú cưng", "pet", "thú y"],
    cat: ["Mèo", "mèo", "cát mèo", "pate"],
    "tropical-fish": ["Cá cảnh", "cá cảnh", "bể cá"],
    bone: ["Đồ ăn thú cưng", "đồ ăn cho chó", "thức ăn cho chó", "hạt cho chó", "hạt cho mèo"],
  } },
  { name: "Lễ Tết, quà", icons: {
    gift: ["Quà tặng", "quà", "quà tặng", "tặng", "mua quà"],
    lixi: ["Lì xì", "lì xì", "mừng tuổi", "phong bao", "tết"],
    bouquet: ["Hoa", "hoa", "bó hoa", "mua hoa", "điện hoa"],
    rose: ["Hoa hồng", "hoa hồng", "valentine", "8 3", "20 10"],
    wedding: ["Đám cưới", "đám cưới", "mừng cưới", "đi cưới", "ăn cưới", "tiền mừng"],
    christmas: ["Giáng sinh", "giáng sinh", "noel", "christmas"],
    lantern: ["Đèn lồng", "đèn lồng", "rằm", "đèn ông sao"],
    candle: ["Cúng, lễ", "cúng", "đồ cúng", "nhang", "hương", "giỗ", "đám giỗ"],
    pray: ["Đi chùa", "chùa", "đi chùa", "đi lễ", "công đức", "nhà thờ"],
    urn: ["Đám tang", "đám tang", "đám ma", "phúng viếng", "viếng"],
    handshake: ["Từ thiện", "từ thiện", "ủng hộ", "quyên góp"],
  } },
  { name: "Tiền bạc", icons: {
    banknote: ["Tiền mặt", "tiền mặt", "rút tiền", "đổi tiền"],
    "credit-card": ["Thẻ", "thẻ tín dụng", "trả thẻ", "phí thẻ", "visa card"],
    bank: ["Ngân hàng", "ngân hàng", "phí ngân hàng", "phí chuyển khoản"],
    "hand-coins": ["Thưởng, thu khác", "thưởng", "tiền thưởng", "bonus", "hoàn tiền", "cashback"],
    coin: ["Bán đồ", "bán đồ", "thanh lý", "bán hàng", "bán"],
    invest: ["Đầu tư", "đầu tư", "chứng khoán", "cổ phiếu", "lãi", "tiền lãi", "crypto"],
    piggy: ["Tiết kiệm", "tiết kiệm", "gửi tiết kiệm", "heo đất"],
    "money-wings": ["Trả nợ", "trả nợ", "trả góp", "góp", "cho vay", "vay"],
    "chart-down": ["Lỗ", "lỗ", "thua lỗ", "mất tiền"],
    tax: ["Thuế, phí", "thuế", "phí", "lệ phí", "phạt", "nộp phạt", "công chứng"],
  } },
  { name: "Khác", icons: {
    cigarette: ["Thuốc lá", "thuốc lá", "thuốc lào", "vape", "pod"],
    tag: ["Khác", "khác"],
  } },
] as const;

/** Gộp tên hình của mọi nhóm (điều kiện phân phối lấy khóa của từng nhóm rồi hợp lại). */
type KeysOf<T> = T extends unknown ? keyof T & string : never;
export type CategoryIconName = KeysOf<(typeof GROUPS)[number]["icons"]>;

/** Tên hình được phép lưu trong DB, theo thứ tự nhóm. */
export const CATEGORY_ICONS = GROUPS.flatMap((g) => Object.keys(g.icons)) as [CategoryIconName, ...CategoryIconName[]];

const INFO = new Map<string, readonly string[]>(GROUPS.flatMap((g) => Object.entries(g.icons)));
export const isIconName = (name: unknown): name is CategoryIconName => typeof name === "string" && INFO.has(name);
/** Nhãn tiếng Việt của hình, ví dụ noodles là "Phở, bún, mì". */
export const iconLabel = (name: string) => INFO.get(name)?.[0] ?? name;
/** Từ khóa của hình, dùng để tự chọn hình theo ghi chú và để tìm trong màn chọn hình. */
export const iconWords = (name: string) => INFO.get(name)?.slice(1) ?? [];
/** Các nhóm cho màn chọn hình. */
export const ICON_GROUPS: { name: string; icons: CategoryIconName[] }[] = GROUPS.map((g) => ({ name: g.name, icons: Object.keys(g.icons) as CategoryIconName[] }));

/** Chữ thường, gộp dấu cách; fold còn bỏ dấu tiếng Việt để khớp cả khi gõ không dấu. */
const lower = (s: string) => s.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}+]+/gu, " ").trim();
export const foldText = (s: string) => lower(s).normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");

type Index = { exact: [string, CategoryIconName][]; folded: [string, CategoryIconName][] };
let index: Index | null = null;
function buildIndex(): Index {
  const pairs = GROUPS.flatMap((g) => (Object.entries(g.icons) as [CategoryIconName, readonly string[]][]).flatMap(([name, [, ...words]]) => words.map((w) => [w, name] as const)));
  const longestFirst = (a: [string, CategoryIconName], b: [string, CategoryIconName]) => b[0].length - a[0].length;
  // Bỏ dấu thì tiếng ngắn dễ trùng nghĩa (cho/chợ, ban/bán/bạn, ga/gà): chỉ giữ từ khóa có từ hai tiếng hoặc dài từ 5 chữ.
  const clear = (w: string) => w.includes(" ") || w.length >= 5;
  return {
    exact: pairs.map(([w, n]): [string, CategoryIconName] => [lower(w), n]).sort(longestFirst),
    folded: pairs.map(([w, n]): [string, CategoryIconName] => [foldText(w), n]).filter(([w]) => clear(w)).sort(longestFirst),
  };
}

/**
 * Hình hợp với ghi chú, theo từ khóa dài nhất khớp được: "ăn phở" ra noodles (phở dài hơn ăn), "trà sữa" ra bubble-tea.
 * Ghi chú gõ không dấu thì khớp thêm bản không dấu của từ khóa ("tra sua"). Không khớp gì thì null.
 */
export function suggestIcon(note: string): CategoryIconName | null {
  const text = lower(note);
  if (!text) return null;
  index ??= buildIndex();
  const find = (padded: string, words: [string, CategoryIconName][]) => words.find(([w]) => padded.includes(` ${w} `))?.[1] ?? null;
  const exact = find(` ${text} `, index.exact);
  if (exact) return exact;
  const folded = foldText(note);
  return folded === text ? find(` ${folded} `, index.folded) : null;
}
