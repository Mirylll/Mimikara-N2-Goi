// Tệp sinh tự động bởi scripts/export-unit.mjs — không sửa tay.
import type { RoadmapItem } from '$lib/types';

export const DATA_VERSION = '4915abe48b';

export const ROADMAP: RoadmapItem[] = [
  {
    "no": "01",
    "name": "Danh từ A (名詞 A)",
    "nameVi": "Danh từ A",
    "nameJa": "名詞 A",
    "start": "1",
    "end": "100",
    "scope": "Danh từ A (1–50, 51–100), コラム 1 Ký hiệu, コラム 2 Biểu hiện thời gian",
    "words": 100
  },
  {
    "no": "02",
    "name": "Động từ A (動詞 A)",
    "nameVi": "Động từ A",
    "nameJa": "動詞 A",
    "start": "101",
    "end": "220",
    "scope": "Động từ A (101–160, 161–220), コラム 3 Y tế/Bệnh viện, コラム 4 Chào hỏi, コラム 5 Chỉ đường",
    "words": 120
  },
  {
    "no": "03",
    "name": "Tính từ A (形容詞 A)",
    "nameVi": "Tính từ A",
    "nameJa": "形容詞 A",
    "start": "221",
    "end": "270",
    "scope": "Tính từ A (221–270), コラム 6 Hiện tượng sinh lý, コラム 7 Biểu đồ",
    "words": 50
  },
  {
    "no": "04",
    "name": "Danh từ B + Tổng hợp 1 (名詞 B + まとめ 1)",
    "nameVi": "Danh từ B + Tổng hợp 1",
    "nameJa": "名詞 B + まとめ 1",
    "start": "271",
    "end": "460",
    "scope": "Danh từ B (271–370), まとめ 1 Động từ ghép (371–460), コラム 8 Thiên tai, コラム 9 Khí tượng, コラム 10 Tai nạn",
    "words": 190
  },
  {
    "no": "05",
    "name": "Katakana A (カタカナ A)",
    "nameVi": "Katakana A",
    "nameJa": "カタカナ A",
    "start": "461",
    "end": "510",
    "scope": "Katakana A (461–510), コラム 11 Văn phòng phẩm",
    "words": 50
  },
  {
    "no": "06",
    "name": "Phó từ A + Liên từ (副詞 A + 接続詞)",
    "nameVi": "Phó từ A + Liên từ",
    "nameJa": "副詞 A + 接続詞",
    "start": "511",
    "end": "580",
    "scope": "Phó từ A & Liên từ (511–580), コラム 12 Tính cách, コラム 13 Nét đặc trưng Xuân – Hạ",
    "words": 70
  },
  {
    "no": "07",
    "name": "Danh từ C + Tổng hợp 2 (名詞 C + まとめ 2)",
    "nameVi": "Danh từ C + Tổng hợp 2",
    "nameJa": "名詞 C + まとめ 2",
    "start": "581",
    "end": "680",
    "scope": "Danh từ C (581–655), まとめ 2 Danh từ cùng chữ Hán (656–680), コラム 14 Nhà kiểu Nhật, コラム 15 Công ty, コラム 16 Thu – Đông",
    "words": 100
  },
  {
    "no": "08",
    "name": "Động từ B (動詞 B)",
    "nameVi": "Động từ B",
    "nameJa": "動詞 B",
    "start": "681",
    "end": "790",
    "scope": "Động từ B (681–740, 741–790), コラム 17 Nội tạng",
    "words": 110
  },
  {
    "no": "09",
    "name": "Katakana B (カタカナ B)",
    "nameVi": "Katakana B",
    "nameJa": "カタカナ B",
    "start": "791",
    "end": "840",
    "scope": "Katakana B (791–840)",
    "words": 50
  },
  {
    "no": "10",
    "name": "Tính từ B (形容詞 B)",
    "nameVi": "Tính từ B",
    "nameJa": "形容詞 B",
    "start": "841",
    "end": "890",
    "scope": "Tính từ B (841–890), コラム 18 Lĩnh vực học thuật",
    "words": 50
  },
  {
    "no": "11",
    "name": "Danh từ D (名詞 D)",
    "nameVi": "Danh từ D",
    "nameJa": "名詞 D",
    "start": "891",
    "end": "990",
    "scope": "Danh từ D (891–940, 941–990), コラム 19 Sinh vật, コラム 20 Vấn đề môi trường",
    "words": 100
  },
  {
    "no": "12",
    "name": "Động từ C (動詞 C)",
    "nameVi": "Động từ C",
    "nameJa": "動詞 C",
    "start": "991",
    "end": "1090",
    "scope": "Động từ C (991–1040, 1041–1090), コラム 21 Đời thường & Trang trọng, コラム 22 Ngành công nghiệp",
    "words": 100
  },
  {
    "no": "13",
    "name": "Phó từ B + Liên thể từ (副詞 B + 連体詞)",
    "nameVi": "Phó từ B + Liên thể từ",
    "nameJa": "副詞 B + 連体詞",
    "start": "1091",
    "end": "1160",
    "scope": "Phó từ B & Liên thể từ (1091–1160), コラム 23 Tiền tố phủ định (未・無・不・非...)",
    "words": 70
  }
];

export const AVAILABLE_UNITS: readonly string[] = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13'];

export const AVAILABLE_WORDS: number = 1160;
