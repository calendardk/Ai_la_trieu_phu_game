/**
 * Ngân hàng câu hỏi tiếng Việt đã kiểm chứng cho Ai là triệu phú – Việt Nam 2026.
 * 15 cấp độ từ dễ đến rất khó, đa chủ đề, mỗi câu có duy nhất 1 đáp án đúng và giải thích xác minh.
 * Tuyệt đối giữ `correctIndex` và `explanation` ở phía server cho đến khi công bố.
 */

export const QUESTION_BANK = [
  // ==================== CẤP ĐỘ 1 (1.000.000 đ) ====================
  {
    id: 'L1_01',
    level: 1,
    topic: 'Đời sống',
    question: 'Theo câu thành ngữ quen thuộc của người Việt, "Đói cho sạch, rách cho..." điều gì?',
    options: ['Thơm', 'Đẹp', 'Bền', 'Ấm'],
    correctIndex: 0,
    explanation: 'Thành ngữ đầy đủ là "Đói cho sạch, rách cho thơm", khuyên con người giữ gìn phẩm giá, liêm khiết trong mọi hoàn cảnh.'
  },
  {
    id: 'L1_02',
    level: 1,
    topic: 'Địa lý Việt Nam',
    question: 'Thủ đô của nước Cộng hòa Xã hội Chủ nghĩa Việt Nam là thành phố nào?',
    options: ['Thành phố Hồ Chí Minh', 'Đà Nẵng', 'Hà Nội', 'Huế'],
    correctIndex: 2,
    explanation: 'Hà Nội là thủ đô của nước Cộng hòa Xã hội Chủ nghĩa Việt Nam, trung tâm chính trị và văn hóa của cả nước.'
  },
  {
    id: 'L1_03',
    level: 1,
    topic: 'Văn hóa',
    question: 'Loại bánh truyền thống hình vuông thường không thể thiếu trong mâm cỗ Tết Nguyên đán ở miền Bắc Việt Nam là bánh gì?',
    options: ['Bánh chưng', 'Bánh xèo', 'Bánh cuốn', 'Bánh bột lọc'],
    correctIndex: 0,
    explanation: 'Bánh chưng hình vuông gói bằng lá dong với gạo nếp, đậu xanh và thịt lợn là biểu tượng quen thuộc của Tết miền Bắc.'
  },
  {
    id: 'L1_04',
    level: 1,
    topic: 'Khoa học',
    question: 'Trong điều kiện áp suất khí quyển tiêu chuẩn, nước tinh khiết sôi ở nhiệt độ bao nhiêu độ C?',
    options: ['50 độ C', '80 độ C', '100 độ C', '120 độ C'],
    correctIndex: 2,
    explanation: 'Ở áp suất tiêu chuẩn 1 atm, nước tinh khiết đóng băng ở 0 độ C và sôi ở 100 độ C.'
  },
  {
    id: 'L1_05',
    level: 1,
    topic: 'Đời sống',
    question: 'Một năm nhuận theo Dương lịch có bao nhiêu ngày?',
    options: ['364 ngày', '365 ngày', '366 ngày', '367 ngày'],
    correctIndex: 2,
    explanation: 'Năm nhuận Dương lịch có thêm ngày 29 tháng 2, nâng tổng số ngày trong năm lên 366 ngày.'
  },
  {
    id: 'L1_06',
    level: 1,
    topic: 'Thể thao',
    question: 'Trong môn bóng đá 11 người, vị trí nào được phép dùng tay chạm bóng trong khu vực vòng cấm địa của đội mình?',
    options: ['Tiền đạo', 'Trung vệ', 'Tiền vệ', 'Thủ môn'],
    correctIndex: 3,
    explanation: 'Thủ môn là cầu thủ duy nhất trên sân được phép dùng tay chơi bóng trong vòng cấm địa đội nhà theo luật bóng đá.'
  },

  // ==================== CẤP ĐỘ 2 (2.000.000 đ) ====================
  {
    id: 'L2_01',
    level: 2,
    topic: 'Khoa học',
    question: 'Hành tinh nào trong Hệ Mặt Trời được mệnh danh là "Hành tinh Đỏ"?',
    options: ['Sao Kim', 'Sao Hỏa', 'Sao Mộc', 'Sao Thủy'],
    correctIndex: 1,
    explanation: 'Sao Hỏa có bề mặt giàu oxit sắt tạo nên sắc đỏ đặc trưng khi quan sát từ Trái Đất.'
  },
  {
    id: 'L2_02',
    level: 2,
    topic: 'Địa lý Việt Nam',
    question: 'Vịnh Hạ Long — Di sản Thiên nhiên Thế giới — nằm ở tỉnh nào của Việt Nam?',
    options: ['Hải Phòng', 'Quảng Ninh', 'Thanh Hóa', 'Khánh Hòa'],
    correctIndex: 1,
    explanation: 'Vịnh Hạ Long thuộc tỉnh Quảng Ninh, nổi tiếng với hàng nghìn đảo đá vôi kỳ vĩ trên biển.'
  },
  {
    id: 'L2_03',
    level: 2,
    topic: 'Văn học',
    question: 'Tác phẩm truyện thơ nổi tiếng "Truyện Kiều" là kiệt tác của đại thi hào nào?',
    options: ['Nguyễn Trãi', 'Nguyễn Du', 'Hồ Xuân Hương', 'Nguyễn Đình Chiểu'],
    correctIndex: 1,
    explanation: 'Đại thi hào Nguyễn Du sáng tác "Truyện Kiều" gồm 3.254 câu thơ lục bát bằng chữ Nôm.'
  },
  {
    id: 'L2_04',
    level: 2,
    topic: 'Âm nhạc',
    question: 'Nhạc sĩ Văn Cao là tác giả của ca khúc nào trở thành Quốc ca của nước Việt Nam?',
    options: ['Tiến quân ca', 'Lên đàng', 'Giải phóng miền Nam', 'Như có Bác trong ngày đại thắng'],
    correctIndex: 0,
    explanation: 'Ca khúc "Tiến quân ca" được nhạc sĩ Văn Cao sáng tác năm 1944 và được chọn làm Quốc ca Việt Nam.'
  },
  {
    id: 'L2_05',
    level: 2,
    topic: 'Khoa học',
    question: 'Khí nào chiếm tỷ lệ thể tích lớn nhất trong bầu khí quyển Trái Đất?',
    options: ['Oxy', 'Carbon dioxide', 'Nitơ', 'Hydro'],
    correctIndex: 2,
    explanation: 'Khí Nitơ chiếm khoảng 78% thể tích khí quyển Trái Đất, còn Oxy chiếm khoảng 21%.'
  },
  {
    id: 'L2_06',
    level: 2,
    topic: 'Văn hóa',
    question: 'Theo truyền thuyết Việt Nam, vị vua nào đã trả lại thanh gươm thần cho Rùa Vàng ở hồ Lục Thủy?',
    options: ['Lý Thái Tổ', 'Lê Thái Tổ', 'Trần Nhân Tông', 'Quang Trung'],
    correctIndex: 1,
    explanation: 'Vua Lê Thái Tổ (Lê Lợi) gắn liền với truyền thuyết trả gươm cho Rùa Vàng, từ đó hồ có tên là Hồ Hoàn Kiếm (Hồ Gươm).'
  },

  // ==================== CẤP ĐỘ 3 (3.000.000 đ) ====================
  {
    id: 'L3_01',
    level: 3,
    topic: 'Địa lý thế giới',
    question: 'Châu lục nào có diện tích lớn nhất trên Trái Đất?',
    options: ['Châu Phi', 'Châu Mỹ', 'Châu Á', 'Châu Âu'],
    correctIndex: 2,
    explanation: 'Châu Á là châu lục lớn nhất thế giới cả về diện tích (khoảng 44,5 triệu km²) lẫn dân số.'
  },
  {
    id: 'L3_02',
    level: 3,
    topic: 'Khoa học',
    question: 'Trong bảng tuần hoàn các nguyên tố hóa học, ký hiệu "Au" đại diện cho kim loại nào?',
    options: ['Bạc', 'Vàng', 'Nhôm', 'Đồng'],
    correctIndex: 1,
    explanation: '"Au" bắt nguồn từ tiếng Latin "Aurum", là ký hiệu hóa học của nguyên tố Vàng.'
  },
  {
    id: 'L3_03',
    level: 3,
    topic: 'Lịch sử Việt Nam',
    question: 'Chiến thắng Điện Biên Phủ "lừng lẫy năm châu, chấn động địa cầu" diễn ra vào năm nào?',
    options: ['1945', '1950', '1954', '1975'],
    correctIndex: 2,
    explanation: 'Chiến dịch Điện Biên Phủ kết thúc thắng lợi vào ngày 7 tháng 5 năm 1954.'
  },
  {
    id: 'L3_04',
    level: 3,
    topic: 'Địa lý Việt Nam',
    question: 'Đỉnh núi nào được mệnh danh là "Nóc nhà Đông Dương"?',
    options: ['Bạch Mã', 'Fansipan', 'Ngọc Linh', 'Langbiang'],
    correctIndex: 1,
    explanation: 'Đỉnh Fansipan thuộc dãy Hoàng Liên Sơn cao 3.143 mét, là đỉnh núi cao nhất Việt Nam và bán đảo Đông Dương.'
  },
  {
    id: 'L3_05',
    level: 3,
    topic: 'Nghệ thuật',
    question: 'Bức họa nổi tiếng "Mona Lisa" là tác phẩm của danh họa thời Phục hưng nào?',
    options: ['Michelangelo', 'Leonardo da Vinci', 'Raphael', 'Vincent van Gogh'],
    correctIndex: 1,
    explanation: 'Leonardo da Vinci vẽ bức "Mona Lisa" vào đầu thế kỷ 16; hiện tác phẩm được trưng bày tại Bảo tàng Louvre, Paris.'
  },
  {
    id: 'L3_06',
    level: 3,
    topic: 'Công nghệ',
    question: 'Trong tin học, cụm từ viết tắt "CPU" dùng để chỉ bộ phận nào của máy tính?',
    options: ['Bộ nhớ truy cập ngẫu nhiên', 'Bộ xử lý trung tâm', 'Ổ cứng thể rắn', 'Bo mạch chủ'],
    correctIndex: 1,
    explanation: 'CPU là viết tắt của Central Processing Unit — Bộ xử lý trung tâm của máy tính.'
  },

  // ==================== CẤP ĐỘ 4 (4.000.000 đ) ====================
  {
    id: 'L4_01',
    level: 4,
    topic: 'Lịch sử Việt Nam',
    question: 'Năm 1010, vua Lý Thái Tổ đã ban Chiếu dời đô từ Hoa Lư về kinh thành nào?',
    options: ['Cổ Loa', 'Thăng Long', 'Phú Xuân', 'Tây Đô'],
    correctIndex: 1,
    explanation: 'Mùa thu năm 1010, vua Lý Công Uẩn dời đô từ Hoa Lư (Ninh Bình) về thành Đại La và đổi tên thành Thăng Long.'
  },
  {
    id: 'L4_02',
    level: 4,
    topic: 'Văn học',
    question: 'Ai là tác giả của tác phẩm văn học thiếu nhi kinh điển "Dế Mèn phiêu lưu ký"?',
    options: ['Nam Cao', 'Tô Hoài', 'Nguyễn Nhật Ánh', 'Ngô Tất Tố'],
    correctIndex: 1,
    explanation: 'Nhà văn Tô Hoài xuất bản "Dế Mèn phiêu lưu ký" lần đầu năm 1941, trở thành tác phẩm thiếu nhi kinh điển của Việt Nam.'
  },
  {
    id: 'L4_03',
    level: 4,
    topic: 'Khoa học',
    question: 'Trong cơ thể người, cơ quan nào đảm nhiệm chức năng lọc máu và tạo ra nước tiểu?',
    options: ['Phổi', 'Thận', 'Dạ dày', 'Tụy'],
    correctIndex: 1,
    explanation: 'Hai quả thận lọc chất thải, cân bằng nước và điện giải trong máu để bài tiết qua nước tiểu.'
  },
  {
    id: 'L4_04',
    level: 4,
    topic: 'Địa lý thế giới',
    question: 'Quốc gia nào sau đây có thủ đô là thành phố Canberra?',
    options: ['Canada', 'New Zealand', 'Australia', 'Nam Phi'],
    correctIndex: 2,
    explanation: 'Canberra là thủ đô liên bang của Australia, được quy hoạch giữa hai thành phố lớn là Sydney và Melbourne.'
  },
  {
    id: 'L4_05',
    level: 4,
    topic: 'Thể thao',
    question: 'Biểu tượng Thế vận hội Olympic gồm năm vòng tròn lồng vào nhau đại diện cho điều gì?',
    options: ['Năm môn thể thao cổ đại', 'Năm châu lục gắn kết', 'Năm vị thần Hy Lạp', 'Năm năm tổ chức một lần'],
    correctIndex: 1,
    explanation: 'Năm vòng tròn màu xanh dương, vàng, đen, xanh lá và đỏ tượng trưng cho sự đoàn kết của năm châu lục tham gia Olympic.'
  },
  {
    id: 'L4_06',
    level: 4,
    topic: 'Văn hóa',
    question: 'Đàn bầu — nhạc cụ dân tộc độc đáo của Việt Nam — theo cấu tạo truyền thống có bao nhiêu dây?',
    options: ['1 dây', '2 dây', '3 dây', '4 dây'],
    correctIndex: 0,
    explanation: 'Đàn bầu còn gọi là độc huyền cầm, chỉ có duy nhất một dây nhưng tạo nên âm sắc phong phú nhờ cần đàn đàn hồi.'
  },

  // ==================== CẤP ĐỘ 5 — MỐC AN TOÀN 5.000.000 đ ====================
  {
    id: 'L5_01',
    level: 5,
    topic: 'Lịch sử Việt Nam',
    question: 'Văn Miếu - Quốc Tử Giám, trường đại học đầu tiên của Việt Nam, được xây dựng dưới triều đại nào?',
    options: ['Nhà Ngô', 'Nhà Đinh', 'Nhà Lý', 'Nhà Hậu Lê'],
    correctIndex: 2,
    explanation: 'Văn Miếu được dựng năm 1070 dưới thời vua Lý Thánh Tông, và Quốc Tử Giám được lập năm 1076 dưới thời vua Lý Nhân Tông.'
  },
  {
    id: 'L5_02',
    level: 5,
    topic: 'Địa lý Việt Nam',
    question: 'Con sông nào chảy qua trung tâm thành phố Huế và gắn liền với cầu Trường Tiền?',
    options: ['Sông Hàn', 'Sông Hương', 'Sông Thu Bồn', 'Sông Mã'],
    correctIndex: 1,
    explanation: 'Sông Hương uốn lượn qua trung tâm cố đô Huế, nơi cây cầu Trường Tiền bắc qua hai bờ Bắc – Nam.'
  },
  {
    id: 'L5_03',
    level: 5,
    topic: 'Khoa học',
    question: 'Ánh sáng truyền đi nhanh nhất trong môi trường nào sau đây?',
    options: ['Nước tinh khiết', 'Thủy tinh', 'Không khí', 'Chân không'],
    correctIndex: 3,
    explanation: 'Ánh sáng đạt tốc độ cực đại xấp xỉ 299.792 km/giây trong môi trường chân không.'
  },
  {
    id: 'L5_04',
    level: 5,
    topic: 'Văn hóa',
    question: 'Loại hình nghệ thuật "Quan họ" được UNESCO ghi danh là Di sản văn hóa phi vật thể đại diện của nhân loại xuất phát từ vùng văn hóa nào?',
    options: ['Kinh Bắc', 'Xứ Đoài', 'Xứ Thanh', 'Nam Bộ'],
    correctIndex: 0,
    explanation: 'Dân ca Quan họ bắt nguồn từ vùng Kinh Bắc (tỉnh Bắc Ninh và Bắc Giang), được UNESCO ghi danh năm 2009.'
  },
  {
    id: 'L5_05',
    level: 5,
    topic: 'Địa lý thế giới',
    question: 'Kênh đào Suez nối liền Biển Đỏ với vùng biển nào?',
    options: ['Biển Đen', 'Biển Địa Trung Hải', 'Biển Caspi', 'Biển Ả Rập'],
    correctIndex: 1,
    explanation: 'Kênh đào Suez ở Ai Cập nối Địa Trung Hải với Biển Đỏ, rút ngắn tuyến hàng hải giữa châu Âu và châu Á.'
  },
  {
    id: 'L5_06',
    level: 5,
    topic: 'Âm nhạc',
    question: 'Nhạc sĩ Trịnh Công Sơn là tác giả của ca khúc nổi tiếng nào sau đây?',
    options: ['Diễm xưa', 'Hà Nội mùa thu', 'Chiếc khăn piêu', 'Quê hương'],
    correctIndex: 0,
    explanation: '"Diễm xưa" là một trong những tình khúc tiêu biểu nhất của cố nhạc sĩ Trịnh Công Sơn, gắn liền với xứ Huế.'
  },

  // ==================== CẤP ĐỘ 6 (6.000.000 đ — MỞ HAI NHÀ THÔNG THÁI) ====================
  {
    id: 'L6_01',
    level: 6,
    topic: 'Khoa học',
    question: 'Nhà bác học nào đã phát minh ra định luật vạn vật hấp dẫn và ba định luật chuyển động cơ học?',
    options: ['Galileo Galilei', 'Isaac Newton', 'Albert Einstein', 'Nikola Tesla'],
    correctIndex: 1,
    explanation: 'Isaac Newton công bố ba định luật chuyển động và định luật vạn vật hấp dẫn trong tác phẩm "Principia" năm 1687.'
  },
  {
    id: 'L6_02',
    level: 6,
    topic: 'Lịch sử Việt Nam',
    question: 'Trong cuộc kháng chiến chống quân Nguyên – Mông năm 1285, Hội nghị các bô lão thể hiện ý chí "Sát Thát" được tổ chức ở đâu?',
    options: ['Bình Than', 'Diên Hồng', 'Tân Trào', 'Pác Bó'],
    correctIndex: 1,
    explanation: 'Hội nghị Diên Hồng do Thượng hoàng Trần Thánh Tông triệu tập tại kinh thành Thăng Long đầu năm 1285, các bô lão đồng thanh hô "Đánh!".'
  },
  {
    id: 'L6_03',
    level: 6,
    topic: 'Địa lý Việt Nam',
    question: 'Hang Sơn Đoòng — hang động tự nhiên lớn nhất thế giới — nằm trong Vườn quốc gia nào?',
    options: ['Cúc Phương', 'Phong Nha – Kẻ Bàng', 'Ba Bể', 'Cát Tiên'],
    correctIndex: 1,
    explanation: 'Hang Sơn Đoòng thuộc quần thể Vườn quốc gia Phong Nha – Kẻ Bàng (tỉnh Quảng Bình).'
  },
  {
    id: 'L6_04',
    level: 6,
    topic: 'Văn học',
    question: 'Nhân vật Chí Phèo và Thị Nở xuất hiện trong truyện ngắn nổi tiếng của nhà văn nào?',
    options: ['Vũ Trọng Phụng', 'Nam Cao', 'Nguyễn Công Hoan', 'Thạch Lam'],
    correctIndex: 1,
    explanation: 'Truyện ngắn "Chí Phèo" (tên ban đầu là "Cái lò gạch cũ") là kiệt tác hiện thực phê phán của nhà văn Nam Cao.'
  },
  {
    id: 'L6_05',
    level: 6,
    topic: 'Địa lý thế giới',
    question: 'Sa mạc Sahara nằm ở khu vực nào của châu Phi?',
    options: ['Bắc Phi', 'Nam Phi', 'Đông Phi', 'Trung Phi'],
    correctIndex: 0,
    explanation: 'Sahara là sa mạc nóng lớn nhất thế giới, trải rộng khắp khu vực Bắc Phi qua hơn 10 quốc gia.'
  },
  {
    id: 'L6_06',
    level: 6,
    topic: 'Công nghệ',
    question: 'Giao thức nền tảng dùng để truyền tải siêu văn bản giữa trình duyệt và máy chủ web có tên viết tắt là gì?',
    options: ['FTP', 'SMTP', 'HTTP', 'SSH'],
    correctIndex: 2,
    explanation: 'HTTP (HyperText Transfer Protocol) là giao thức truyền tải siêu văn bản nền tảng của World Wide Web.'
  },

  // ==================== CẤP ĐỘ 7 (8.000.000 đ) ====================
  {
    id: 'L7_01',
    level: 7,
    topic: 'Khoa học',
    question: 'Trong hệ đơn vị quốc tế SI, đơn vị đo điện trở được đặt theo tên nhà vật lý người Đức nào?',
    options: ['Alessandro Volta', 'André-Marie Ampère', 'Georg Simon Ohm', 'Michael Faraday'],
    correctIndex: 2,
    explanation: 'Đơn vị đo điện trở là Ohm (ký hiệu Ω), đặt theo tên nhà vật lý Georg Simon Ohm.'
  },
  {
    id: 'L7_02',
    level: 7,
    topic: 'Lịch sử Việt Nam',
    question: 'Tác phẩm "Bình Ngô đại cáo" tổng kết cuộc khởi nghĩa Lam Sơn do ai soạn thảo thừa lệnh Lê Lợi?',
    options: ['Nguyễn Trãi', 'Lê Văn Hưu', 'Ngô Sĩ Liên', 'Chu Văn An'],
    correctIndex: 0,
    explanation: 'Nguyễn Trãi thay mặt Bình Định Vương Lê Lợi viết "Bình Ngô đại cáo" đầu năm 1428, được xem như bản tuyên ngôn độc lập thứ hai của dân tộc.'
  },
  {
    id: 'L7_03',
    level: 7,
    topic: 'Địa lý thế giới',
    question: 'Thành phố Istanbul của Thổ Nhĩ Kỳ nổi tiếng với đặc điểm địa lý độc đáo nào?',
    options: ['Nằm hoàn toàn dưới mực nước biển', 'Nằm trên hai châu lục Á và Âu', 'Là thủ đô cao nhất thế giới', 'Không có đường bờ biển'],
    correctIndex: 1,
    explanation: 'Eo biển Bosphorus chia Istanbul thành hai phần thuộc châu Âu và châu Á, khiến nơi đây là thành phố xuyên lục địa nổi tiếng.'
  },
  {
    id: 'L7_04',
    level: 7,
    topic: 'Khoa học',
    question: 'Vitamin nào thường được tổng hợp chủ yếu khi da người tiếp xúc hợp lý với ánh nắng mặt trời?',
    options: ['Vitamin A', 'Vitamin B12', 'Vitamin C', 'Vitamin D'],
    correctIndex: 3,
    explanation: 'Tia UVB trong ánh nắng giúp tiền chất dưới da chuyển hóa thành Vitamin D, thiết yếu cho việc hấp thụ canxi.'
  },
  {
    id: 'L7_05',
    level: 7,
    topic: 'Nghệ thuật',
    question: 'Nhà soạn nhạc cổ điển vĩ đại Ludwig van Beethoven đã hoàn thành Bản giao hưởng số 9 trong tình trạng đặc biệt nào?',
    options: ['Khi mới 15 tuổi', 'Khi đã bị điếc hoàn toàn', 'Khi sống ở nước Anh', 'Chỉ viết cho đàn piano'],
    correctIndex: 1,
    explanation: 'Beethoven hoàn thành Bản giao hưởng số 9 (có đoạn "Ode to Joy") năm 1824 khi ông đã hoàn toàn mất thính lực.'
  },
  {
    id: 'L7_06',
    level: 7,
    topic: 'Văn hóa',
    question: 'Lễ hội Đền Hùng tưởng nhớ các Vua Hùng được tổ chức chính vào ngày nào theo Âm lịch hằng năm?',
    options: ['Mùng 3 tháng 3', 'Mùng 10 tháng 3', 'Rằm tháng Giêng', 'Mùng 5 tháng 5'],
    correctIndex: 1,
    explanation: 'Giỗ Tổ Hùng Vương diễn ra vào ngày mùng 10 tháng 3 Âm lịch hằng năm tại Khu di tích lịch sử Đền Hùng, Phú Thọ.'
  },

  // ==================== CẤP ĐỘ 8 (10.000.000 đ) ====================
  {
    id: 'L8_01',
    level: 8,
    topic: 'Địa lý Việt Nam',
    question: 'Đảo lớn nhất Việt Nam tính theo diện tích tự nhiên là hòn đảo nào?',
    options: ['Cát Bà', 'Phú Quốc', 'Côn Sơn', 'Lý Sơn'],
    correctIndex: 1,
    explanation: 'Đảo Phú Quốc (tỉnh Kiên Giang) có diện tích gần 574 km², là hòn đảo lớn nhất Việt Nam.'
  },
  {
    id: 'L8_02',
    level: 8,
    topic: 'Khoa học',
    question: 'Loại kim loại duy nhất tồn tại ở thể lỏng trong điều kiện nhiệt độ phòng tiêu chuẩn (khoảng 20–25 độ C) là gì?',
    options: ['Gali', 'Thủy ngân', 'Chì', 'Natri'],
    correctIndex: 1,
    explanation: 'Thủy ngân (Hg) có điểm nóng chảy là -38,83 độ C nên là kim loại duy nhất ở thể lỏng ở nhiệt độ phòng tiêu chuẩn.'
  },
  {
    id: 'L8_03',
    level: 8,
    topic: 'Lịch sử thế giới',
    question: 'Tàu vũ trụ Apollo 11 đã đưa con người lần đầu tiên đặt chân lên Mặt Trăng vào năm nào?',
    options: ['1961', '1965', '1969', '1972'],
    correctIndex: 2,
    explanation: 'Ngày 20 tháng 7 năm 1969, phi hành gia Neil Armstrong bước xuống bề mặt Mặt Trăng trong sứ mệnh Apollo 11.'
  },
  {
    id: 'L8_04',
    level: 8,
    topic: 'Văn học',
    question: 'Bài thơ "Tây Tiến" với câu thơ nổi tiếng "Sông Mã xa rồi Tây Tiến ơi" là sáng tác của nhà thơ nào?',
    options: ['Quang Dũng', 'Chính Hữu', 'Tố Hữu', 'Nguyễn Khoa Điềm'],
    correctIndex: 0,
    explanation: 'Nhà thơ Quang Dũng sáng tác "Tây Tiến" năm 1948 tại Phù Lưu Chanh khi nhớ về đoàn binh Tây Tiến.'
  },
  {
    id: 'L8_05',
    level: 8,
    topic: 'Kinh tế',
    question: 'Chỉ số "CPI" thường được các cơ quan thống kê dùng để đo lường sự biến động của yếu tố kinh tế nào?',
    options: ['Tỷ lệ thất nghiệp', 'Chỉ số giá tiêu dùng', 'Tổng sản phẩm quốc nội', 'Cán cân xuất nhập khẩu'],
    correctIndex: 1,
    explanation: 'CPI (Consumer Price Index) là Chỉ số giá tiêu dùng, thước đo phổ biến nhất để đánh giá mức độ lạm phát.'
  },
  {
    id: 'L8_06',
    level: 8,
    topic: 'Thể thao',
    question: 'Giải vô địch bóng đá thế giới (FIFA World Cup) đầu tiên năm 1930 được tổ chức và giành chức vô địch bởi quốc gia nào?',
    options: ['Brazil', 'Argentina', 'Uruguay', 'Italy'],
    correctIndex: 2,
    explanation: 'Uruguay là nước chủ nhà của kỳ World Cup đầu tiên năm 1930 và cũng giành cúp vô địch sau khi thắng Argentina 4–2 ở chung kết.'
  },

  // ==================== CẤP ĐỘ 9 (14.000.000 đ) ====================
  {
    id: 'L9_01',
    level: 9,
    topic: 'Khoa học',
    question: 'Nhà khoa học nữ Marie Curie là người đầu tiên trong lịch sử giành hai giải Nobel ở hai lĩnh vực khoa học nào?',
    options: ['Vật lý và Sinh học', 'Vật lý và Hóa học', 'Hóa học và Y sinh', 'Toán học và Vật lý'],
    correctIndex: 1,
    explanation: 'Marie Curie nhận giải Nobel Vật lý năm 1903 (nghiên cứu phóng xạ) và giải Nobel Hóa học năm 1911 (khám phá poloni và radi).'
  },
  {
    id: 'L9_02',
    level: 9,
    topic: 'Lịch sử Việt Nam',
    question: 'Ai là vị trạng nguyên trẻ tuổi nhất trong lịch sử khoa cử phong kiến Việt Nam, đỗ trạng nguyên năm 13 tuổi?',
    options: ['Mạc Đĩnh Chi', 'Nguyễn Hiền', 'Lương Thế Vinh', 'Nguyễn Bỉnh Khiêm'],
    correctIndex: 1,
    explanation: 'Nguyễn Hiền (quê Nam Định) đỗ Trạng nguyên khoa thi năm 1247 thời vua Trần Thái Tông khi mới 13 tuổi.'
  },
  {
    id: 'L9_03',
    level: 9,
    topic: 'Địa lý thế giới',
    question: 'Hồ nước ngọt nào có độ sâu lớn nhất thế giới, nằm ở vùng Siberia của Liên bang Nga?',
    options: ['Hồ Victoria', 'Hồ Superior', 'Hồ Baikal', 'Hồ Tanganyika'],
    correctIndex: 2,
    explanation: 'Hồ Baikal sâu tối đa khoảng 1.642 mét và chứa xấp xỉ 20% lượng nước ngọt lỏng bề mặt chưa đóng băng của Trái Đất.'
  },
  {
    id: 'L9_04',
    level: 9,
    topic: 'Công nghệ',
    question: 'Ai là nhà toán học người Anh được xem là cha đẻ của khoa học máy tính lý thuyết và phép thử trí tuệ nhân tạo mang tên ông?',
    options: ['John von Neumann', 'Alan Turing', 'Claude Shannon', 'Tim Berners-Lee'],
    correctIndex: 1,
    explanation: 'Alan Turing đề xuất mô hình Máy Turing (1936) và Phép thử Turing (1950) để đánh giá khả năng biểu hiện trí tuệ của máy tính.'
  },
  {
    id: 'L9_05',
    level: 9,
    topic: 'Văn hóa',
    question: 'Bộ luật thành văn nổi tiếng "Quốc triều hình luật" (thường gọi là Luật Hồng Đức) được ban hành chính thức dưới triều vị vua nào?',
    options: ['Lê Thái Tổ', 'Lê Thánh Tông', 'Gia Long', 'Minh Mạng'],
    correctIndex: 1,
    explanation: 'Luật Hồng Đức được hoàn thiện và ban hành dưới niên hiệu Hồng Đức thời vua Lê Thánh Tông (thế kỷ 15).'
  },
  {
    id: 'L9_06',
    level: 9,
    topic: 'Nghệ thuật',
    question: 'Trong điện ảnh, giải thưởng danh giá "Cành cọ vàng" (Palme d\'Or) được trao tại Liên hoan phim quốc tế nào?',
    options: ['Venice', 'Berlin', 'Cannes', 'Toronto'],
    correctIndex: 2,
    explanation: 'Cành cọ vàng là giải thưởng cao quý nhất dành cho phim xuất sắc nhất tại Liên hoan phim Cannes (Pháp).'
  },

  // ==================== CẤP ĐỘ 10 — MỐC AN TOÀN 22.000.000 đ ====================
  {
    id: 'L10_01',
    level: 10,
    topic: 'Lịch sử Việt Nam',
    question: 'Người Việt Nam đầu tiên bay vào vũ trụ cùng phi hành gia Liên Xô Viktor Gorbatko trên tàu Soyuz 37 năm 1980 là ai?',
    options: ['Phạm Tuân', 'Bùi Thanh Liêm', 'Nguyễn Văn Cốc', 'Nguyễn Thành Trung'],
    correctIndex: 0,
    explanation: 'Anh hùng Lực lượng vũ trang nhân dân Phạm Tuân bay vào vũ trụ ngày 23/7/1980 trên tàu Soyuz 37, trở thành người Việt Nam và người châu Á đầu tiên bay vào không gian.'
  },
  {
    id: 'L10_02',
    level: 10,
    topic: 'Khoa học',
    question: 'Trong sinh học phân tử, hai nhà khoa học James Watson và Francis Crick nổi tiếng với phát hiện cấu trúc xoắn kép của phân tử nào năm 1953?',
    options: ['Protein', 'DNA', 'ATP', 'Hemoglobin'],
    correctIndex: 1,
    explanation: 'Năm 1953, Watson và Crick (dựa trên dữ liệu nhiễu xạ tia X quan trọng của Rosalind Franklin và Maurice Wilkins) công bố mô hình cấu trúc xoắn kép của DNA.'
  },
  {
    id: 'L10_03',
    level: 10,
    topic: 'Địa lý Việt Nam',
    question: 'Điểm cực Đông trên đất liền của nước ta — Mũi Đôi — thuộc địa phận tỉnh nào?',
    options: ['Phú Yên', 'Bình Định', 'Khánh Hòa', 'Ninh Thuận'],
    correctIndex: 2,
    explanation: 'Mũi Đôi trên bán đảo Hòn Gốm, xã Vạn Thạnh, huyện Vạn Ninh, tỉnh Khánh Hòa là điểm cực Đông trên đất liền Việt Nam.'
  },
  {
    id: 'L10_04',
    level: 10,
    topic: 'Văn học thế giới',
    question: 'Nhà văn Colombia Gabriel García Márquez nổi tiếng với kiệt tác chủ nghĩa hiện thực huyền ảo nào?',
    options: ['Trăm năm cô đơn', 'Chiến tranh và hòa bình', 'Ông già và biển cả', 'Nhà giả kim'],
    correctIndex: 0,
    explanation: '"Trăm năm cô đơn" (1967) kể về bảy thế hệ dòng họ Buendía ở ngôi làng Macondo, giúp Gabriel García Márquez nhận giải Nobel Văn học năm 1982.'
  },
  {
    id: 'L10_05',
    level: 10,
    topic: 'Âm nhạc',
    question: 'Vở nhạc kịch nổi tiếng "Hồ Thiên Nga" (Swan Lake) là kiệt tác ballet của nhà soạn nhạc người Nga nào?',
    options: ['Sergei Rachmaninoff', 'Pyotr Ilyich Tchaikovsky', 'Igor Stravinsky', 'Dmitri Shostakovich'],
    correctIndex: 1,
    explanation: 'Pyotr Ilyich Tchaikovsky sáng tác vở ballet "Hồ Thiên Nga" trong giai đoạn 1875–1876.'
  },
  {
    id: 'L10_06',
    level: 10,
    topic: 'Lịch sử thế giới',
    question: 'Hiệp ước nào ký năm 1992 đã chính thức đặt nền móng thành lập Liên minh châu Âu (EU) và đồng tiền chung Euro?',
    options: ['Hiệp ước Versailles', 'Hiệp ước Maastricht', 'Hiệp ước Lisbon', 'Hiệp ước Schengen'],
    correctIndex: 1,
    explanation: 'Hiệp ước Maastricht (ký tại Hà Lan ngày 7/2/1992, có hiệu lực năm 1993) chính thức khai sinh Liên minh châu Âu (EU).'
  },

  // ==================== CẤP ĐỘ 11 (30.000.000 đ) ====================
  {
    id: 'L11_01',
    level: 11,
    topic: 'Lịch sử Việt Nam',
    question: 'Bộ quốc sử cổ nhất còn lưu truyền nguyên vẹn của Việt Nam — "Đại Việt sử ký toàn thư" — được biên soạn khởi đầu từ công trình của sử gia nào thời Hậu Lê?',
    options: ['Ngô Sĩ Liên', 'Phan Huy Chú', 'Lê Quý Đôn', 'Trần Trọng Kim'],
    correctIndex: 0,
    explanation: 'Sử thần Ngô Sĩ Liên vâng lệnh vua Lê Thánh Tông biên soạn "Đại Việt sử ký toàn thư" hoàn thành năm 1479, sau đó được các sử thần đời sau tiếp tục bổ sung.'
  },
  {
    id: 'L11_02',
    level: 11,
    topic: 'Khoa học',
    question: 'Trong thiên văn học, đơn vị khoảng cách "Parsec" xấp xỉ tương đương bao nhiêu năm ánh sáng?',
    options: ['1,26 năm ánh sáng', '3,26 năm ánh sáng', '6,26 năm ánh sáng', '9,46 năm ánh sáng'],
    correctIndex: 1,
    explanation: 'Một parsec (thị sai giây) tương đương khoảng 3,26156 năm ánh sáng, hay khoảng 30,86 nghìn tỷ kilômét.'
  },
  {
    id: 'L11_03',
    level: 11,
    topic: 'Địa lý thế giới',
    question: 'Quốc gia nào có đường biên giới đất liền tiếp giáp với nhiều nước láng giềng nhất trên thế giới (14 quốc gia, cùng kỷ lục với Trung Quốc)?',
    options: ['Brazil', 'Liên bang Nga', 'Ấn Độ', 'Đức'],
    correctIndex: 1,
    explanation: 'Cả Liên bang Nga và Trung Quốc đều giữ kỷ lục tiếp giáp đường biên giới đất liền với 14 quốc gia có chủ quyền.'
  },
  {
    id: 'L11_04',
    level: 11,
    topic: 'Văn hóa',
    question: 'Kỳ đài và kinh thành cổ của triều đại nào tại Việt Nam có tên gọi "Tây Đô", ngày nay là Di sản Văn hóa Thế giới Thành Nhà Hồ?',
    options: ['Nhà Trần', 'Nhà Hồ', 'Nhà Mạc', 'Nhà Tây Sơn'],
    correctIndex: 1,
    explanation: 'Thành Nhà Hồ (Tây Đô) ở Vĩnh Lộc, Thanh Hóa được Hồ Quý Ly xây dựng bằng đá khối lớn năm 1397.'
  },
  {
    id: 'L11_05',
    level: 11,
    topic: 'Kinh tế',
    question: 'Thuật ngữ "Hội chứng Hà Lan" (Dutch Disease) trong kinh tế học mô tả hiện tượng nào?',
    options: ['Khủng hoảng nợ công do chi tiêu quốc phòng', 'Bùng nổ xuất khẩu tài nguyên làm tăng giá nội tệ và suy yếu ngành sản xuất khác', 'Lạm phát phi mã do in tiền quá mức', 'Suy thoái kéo dài do dân số già hóa nhanh'],
    correctIndex: 1,
    explanation: 'Hội chứng Hà Lan bắt nguồn từ thập niên 1960 khi Hà Lan khai thác mỏ khí đốt lớn khiến đồng nội tệ tăng giá, làm giảm sức cạnh tranh của công nghiệp chế tạo.'
  },

  // ==================== CẤP ĐỘ 12 (60.000.000 đ) ====================
  {
    id: 'L12_01',
    level: 12,
    topic: 'Khoa học',
    question: 'Giải thưởng toán học Fields cao quý đầu tiên của người Việt Nam (năm 2010) được trao cho Giáo sư Ngô Bảo Châu nhờ chứng minh công trình nào?',
    options: ['Giả thuyết Poincaré', 'Bổ đề cơ bản trong Chương trình Langlands', 'Định lý cuối cùng của Fermat', 'Giả thuyết Riemann'],
    correctIndex: 1,
    explanation: 'Giáo sư Ngô Bảo Châu nhận Huy chương Fields năm 2010 tại Ấn Độ nhờ chứng minh thành công Bổ đề cơ bản (Fundamental Lemma) cho các đại số Lie trong Chương trình Langlands.'
  },
  {
    id: 'L12_02',
    level: 12,
    topic: 'Lịch sử thế giới',
    question: 'Thành cổ Machu Picchu trên dãy Andes (Peru) được xây dựng vào thế kỷ 15 bởi nền văn minh nào?',
    options: ['Maya', 'Aztec', 'Inca', 'Olmec'],
    correctIndex: 2,
    explanation: 'Machu Picchu được hoàng đế Pachacuti của Đế chế Inca xây dựng vào khoảng năm 1450 ở độ cao hơn 2.400 mét.'
  },
  {
    id: 'L12_03',
    level: 12,
    topic: 'Khoa học',
    question: 'Nguyên tố hóa học nào có nhiệt độ nóng chảy cao nhất trong tất cả các kim loại nguyên chất (khoảng 3.422 độ C)?',
    options: ['Titan', 'Bạch kim', 'Vonfram', 'Osmi'],
    correctIndex: 2,
    explanation: 'Vonfram (Tungsten, ký hiệu W) có điểm nóng chảy đạt 3.422 độ C, cao nhất trong các kim loại nguyên chất.'
  },
  {
    id: 'L12_04',
    level: 12,
    topic: 'Nghệ thuật',
    question: 'Bức tranh sơn mài nổi tiếng "Vườn xuân Trung Nam Bắc" — Bảo vật quốc gia của Việt Nam — là tác phẩm của danh họa nào?',
    options: ['Tô Ngọc Vân', 'Nguyễn Gia Trí', 'Bùi Xuân Phái', 'Trần Văn Cẩn'],
    correctIndex: 1,
    explanation: 'Danh họa Nguyễn Gia Trí dành khoảng 20 năm (1969–1989) sáng tác kiệt tác sơn mài "Vườn xuân Trung Nam Bắc", hiện lưu giữ tại Bảo tàng Mỹ thuật TP.HCM.'
  },
  {
    id: 'L12_05',
    level: 12,
    topic: 'Địa lý thế giới',
    question: 'Quốc gia duy nhất trên thế giới có quốc kỳ KHÔNG phải hình chữ nhật hay hình vuông là nước nào?',
    options: ['Bhutan', 'Thụy Sĩ', 'Nepal', 'Vatican'],
    correctIndex: 2,
    explanation: 'Quốc kỳ Nepal gồm hai hình tam giác xếp chồng lên nhau, là quốc kỳ duy nhất trên thế giới không có dạng tứ giác.'
  },

  // ==================== CẤP ĐỘ 13 (120.000.000 đ) ====================
  {
    id: 'L13_01',
    level: 13,
    topic: 'Lịch sử Việt Nam',
    question: 'Niên hiệu đầu tiên được vua Gia Long sử dụng khi lên ngôi hoàng đế lập ra triều Nguyễn năm 1802, đặt quốc hiệu Việt Nam năm 1804, kéo dài đến năm nào?',
    options: ['1815', '1820', '1825', '1830'],
    correctIndex: 1,
    explanation: 'Vua Gia Long (Nguyễn Phúc Ánh) trị vì từ năm 1802 đến khi băng hà năm 1820, sau đó vua Minh Mạng lên ngôi.'
  },
  {
    id: 'L13_02',
    level: 13,
    topic: 'Khoa học',
    question: 'Trong vật lý hạt, hạt cơ bản nào được Máy gia tốc hạt lớn LHC tại CERN xác nhận phát hiện năm 2012, giải thích cơ chế tạo khối lượng cho nhiều hạt cơ bản khác?',
    options: ['Neutrino Tau', 'Quark Đỉnh', 'Boson Higgs', 'Graviton'],
    correctIndex: 2,
    explanation: 'Ngày 4/7/2012, CERN công bố phát hiện hạt Boson Higgs — mảnh ghép then chốt của Mô hình Chuẩn trong vật lý hạt.'
  },
  {
    id: 'L13_03',
    level: 13,
    topic: 'Văn học',
    question: 'Cuốn từ điển Việt – Bồ – La nổi tiếng "Dictionarium Annamiticum Lusitanum et Latinum" xuất bản năm 1651 tại Rome do giáo sĩ nào biên soạn?',
    options: ['Francisco de Pina', 'Alexandre de Rhodes', 'Pigneau de Béhaine', 'Cristoforo Borri'],
    correctIndex: 1,
    explanation: 'Giáo sĩ Alexandre de Rhodes biên soạn và in cuốn Từ điển Việt – Bồ – La năm 1651, mốc son quan trọng trong lịch sử hình thành chữ Quốc ngữ.'
  },
  {
    id: 'L13_04',
    level: 13,
    topic: 'Địa lý thế giới',
    question: 'Đường phân chia hai bán cầu Đông – Tây (Kinh tuyến gốc 0 độ) đi qua Đài thiên văn Hoàng gia ở khu vực nào của nước Anh?',
    options: ['Oxford', 'Cambridge', 'Greenwich', 'Bristol'],
    correctIndex: 2,
    explanation: 'Kinh tuyến 0 độ đi qua Đài thiên văn Hoàng gia Greenwich (phía đông nam London), được quốc tế chọn làm chuẩn từ năm 1884.'
  },
  {
    id: 'L13_05',
    level: 13,
    topic: 'Khoa học',
    question: 'Trong y học hiện đại, nhà sinh vật học người Scotland Alexander Fleming đã tình cờ phát hiện ra loại kháng sinh đầu tiên nào vào năm 1928?',
    options: ['Streptomycin', 'Penicillin', 'Tetracycline', 'Erythromycin'],
    correctIndex: 1,
    explanation: 'Alexander Fleming phát hiện nấm mốc Penicillium notatum tiết ra chất diệt khuẩn năm 1928, mở ra kỷ nguyên kháng sinh với Penicillin.'
  },

  // ==================== CẤP ĐỘ 14 (250.000.000 đ) ====================
  {
    id: 'L14_01',
    level: 14,
    topic: 'Khoa học',
    question: 'Tàu thăm dò không gian nào của NASA, phóng lên năm 1977, đã trở thành vật thể nhân tạo đầu tiên tiến vào không gian liên sao năm 2012?',
    options: ['Pioneer 10', 'Voyager 1', 'New Horizons', 'Cassini'],
    correctIndex: 1,
    explanation: 'Voyager 1 phóng ngày 5/9/1977 đã vượt qua nhật quyển (heliopause) vào tháng 8/2012, trở thành tàu vũ trụ nhân tạo đầu tiên đi vào không gian liên sao.'
  },
  {
    id: 'L14_02',
    level: 14,
    topic: 'Lịch sử Việt Nam',
    question: 'Trong lịch sử Việt Nam, danh sĩ Lê Quý Đôn biên soạn bộ sách bách khoa địa chí nổi tiếng nào ghi chép kỹ lưỡng về vùng Thuận Hóa và Quảng Nam (gồm cả Hoàng Sa, Trường Sa)?',
    options: ['Vân Đài loại ngữ', 'Phủ biên tạp lục', 'Kiến văn tiểu lục', 'Đại Việt thông sử'],
    correctIndex: 1,
    explanation: '"Phủ biên tạp lục" (viết năm 1776) là tư liệu lịch sử cực kỳ quý giá của Lê Quý Đôn ghi chép về tổ chức hành chính, kinh tế, địa lý xứ Đàng Trong cùng hải đội Hoàng Sa.'
  },
  {
    id: 'L14_03',
    level: 14,
    topic: 'Văn hóa thế giới',
    question: 'Phiến đá Rosetta nổi tiếng — chìa khóa giúp Jean-François Champollion giải mã chữ tượng hình Ai Cập cổ đại — được khắc bằng ba hệ chữ nào?',
    options: ['Tượng hình Ai Cập, Chữ bình dân Demotic và Hy Lạp cổ', 'Tượng hình Ai Cập, Chữ hình nêm và Latin', 'Tượng hình Ai Cập, Phoenicia và Hy Lạp cổ', 'Chữ Demotic, Aramaic và Latin'],
    correctIndex: 0,
    explanation: 'Phiến đá Rosetta khắc cùng một sắc lệnh thời Ptolemy V (196 TCN) bằng ba hệ chữ: tượng hình Ai Cập (Hieroglyphs), chữ Demotic và tiếng Hy Lạp cổ.'
  },
  {
    id: 'L14_04',
    level: 14,
    topic: 'Công nghệ',
    question: 'Thuật toán mật mã khóa công khai nền tảng "RSA" công bố năm 1977 được đặt tên theo chữ cái đầu họ của ba nhà khoa học nào?',
    options: ['Rivest, Shamir và Adleman', 'Rabin, Shannon và Allen', 'Richards, Stallman và Aho', 'Ritchie, Stroustrup và Atkinson'],
    correctIndex: 0,
    explanation: 'RSA được đặt theo tên Ron Rivest, Adi Shamir và Leonard Adleman tại MIT, nền tảng bảo mật của giao dịch Internet hiện đại.'
  },
  {
    id: 'L14_05',
    level: 14,
    topic: 'Địa lý thế giới',
    question: 'Khu vực đại dương sâu nhất từng được đo đạc trên Trái Đất — Vực Challenger (Challenger Deep) — nằm ở rãnh đại dương nào?',
    options: ['Rãnh Tonga', 'Rãnh Java', 'Rãnh Mariana', 'Rãnh Puerto Rico'],
    correctIndex: 2,
    explanation: 'Vực Challenger thuộc Rãnh Mariana ở tây Thái Bình Dương, đạt độ sâu gần 10.935 mét dưới mực nước biển.'
  },

  // ==================== CẤP ĐỘ 15 — CÂU HỎI 500.000.000 đ ====================
  {
    id: 'L15_01',
    level: 15,
    topic: 'Khoa học',
    question: 'Trong bảng tuần hoàn hóa học, nguyên tố thứ 118 — nguyên tố nặng nhất hiện được IUPAC chính thức công nhận (Oganesson) — được đặt theo tên nhà vật lý hạt nhân nào?',
    options: ['Dmitri Mendeleev', 'Yuri Oganessian', 'Glenn Seaborg', 'Niels Bohr'],
    correctIndex: 1,
    explanation: 'Nguyên tố số 118 Oganesson (Og) được IUPAC phê duyệt năm 2016 để vinh danh nhà vật lý hạt nhân Yuri Oganessian — người thứ hai trong lịch sử được đặt tên nguyên tố khi còn sống.'
  },
  {
    id: 'L15_02',
    level: 15,
    topic: 'Lịch sử Việt Nam',
    question: 'Năm 1484, dưới triều vua Lê Thánh Tông, việc dựng bia đá ghi danh các Tiến sĩ tại Văn Miếu Hà Nội được khởi xướng bắt đầu từ khoa thi năm nào?',
    options: ['Khoa thi năm 1428', 'Khoa thi năm 1442', 'Khoa thi năm 1460', 'Khoa thi năm 1475'],
    correctIndex: 1,
    explanation: 'Năm 1484, vua Lê Thánh Tông cho dựng đợt bia Tiến sĩ đầu tiên truy ghi từ khoa thi Nhâm Tuất năm Đại Bảo thứ 3 (1442), khi Nguyễn Trực đỗ Trạng nguyên.'
  },
  {
    id: 'L15_03',
    level: 15,
    topic: 'Địa lý thế giới',
    question: 'Điểm "Point Nemo" ở Nam Thái Bình Dương được mệnh danh là "cực bất khả tiếp cận đại dương" vì đặc điểm nào sau đây?',
    options: ['Nơi có dòng hải lưu mạnh nhất thế giới', 'Điểm trên đại dương cách xa mọi vùng đất liền nhất trên Trái Đất', 'Nơi có áp suất khí quyển thấp nhất hành tinh', 'Điểm giao nhau của đường xích đạo và đường đổi ngày quốc tế'],
    correctIndex: 1,
    explanation: 'Point Nemo nằm cách vùng đất liền gần nhất (đảo Ducie, đảo Motu Nui và đảo Maher) khoảng 2.688 km — đôi khi các phi hành gia trên Trạm Vũ trụ ISS còn ở gần điểm này hơn bất kỳ người nào trên đất liền.'
  },
  {
    id: 'L15_04',
    level: 15,
    topic: 'Lịch sử thế giới',
    question: 'Trong lịch sử hàng hải thế kỷ 18, chiếc đồng hồ biển chuẩn xác "H4" giúp giải quyết bài toán xác định kinh độ trên biển là kiệt tác của nghệ nhân người Anh nào?',
    options: ['Christiaan Huygens', 'John Harrison', 'Edmond Halley', 'James Cook'],
    correctIndex: 1,
    explanation: 'Nghệ nhân đồng hồ tự học John Harrison chế tạo đồng hồ hàng hải H4 năm 1759, giải quyết thành công bài toán kinh độ kéo dài hàng thế kỷ.'
  },
  {
    id: 'L15_05',
    level: 15,
    topic: 'Âm nhạc & Văn hóa',
    question: 'Trong truyền thống Nhã nhạc cung đình Huế (Di sản văn hóa phi vật thể đại diện của nhân loại), hai biên chế dàn nhạc lớn tiêu biểu thường được phân biệt với tên gọi nào?',
    options: ['Đại nhạc và Tiểu nhạc', 'Tài tử và Cải lương', 'Nhạc lễ và Chầu văn', 'Ngũ tuyệt và Bát âm'],
    correctIndex: 0,
    explanation: 'Nhã nhạc cung đình triều Nguyễn tổ chức thành hai biên chế tiêu biểu là Đại nhạc (dùng trong các nghi lễ trang nghiêm lớn) và Tiểu nhạc (âm sắc thanh nhã, tinh tế).'
  }
];

/**
 * Chọn 1 bộ 15 câu hỏi không trùng lặp theo đúng cấp độ 1..15,
 * ưu tiên tránh các ID đã dùng gần đây.
 */
export function selectGameQuestions(recentlyUsedIds = []) {
  const recentSet = new Set(recentlyUsedIds);
  const chosen = [];

  for (let level = 1; level <= 15; level++) {
    const candidates = QUESTION_BANK.filter((q) => q.level === level);
    const fresh = candidates.filter((q) => !recentSet.has(q.id));
    const pool = fresh.length > 0 ? fresh : candidates;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    chosen.push(pick);
  }

  return chosen;
}

const QUESTION_BY_ID = new Map(QUESTION_BANK.map((q) => [q.id, q]));

export function getQuestionById(id) {
  return QUESTION_BY_ID.get(id) || null;
}
