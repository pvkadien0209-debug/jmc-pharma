import "server-only";
// Xem tep goc (Dien 08/12/2026): web khong luu tep, khong tu cap quyen. Link thang toi tep tren Google Drive;
// Drive dang de rieng tu, nguoi chua co quyen se thay nut "Yeu cau quyen truy cap" cua Drive -> Drive gui mail cho anh duyet tren Drive.
// Chua co ma Drive (chua chay Apps Script lap ma drive) thi dung link tim dung ten tep.
export const linkDrive = (p: string, driveId?: string) => driveId ? `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/view`
  : `https://drive.google.com/drive/search?q=${encodeURIComponent(`"${String(p).split(/[\\/]/).pop() || ""}"`)}`;
