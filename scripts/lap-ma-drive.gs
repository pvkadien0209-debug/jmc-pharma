// LAP MA DRIVE cho web CRM (Dien 08/12/2026). Chay tren TAI KHOAN GOOGLE CUA ANH, khong qua may chu nao.
// Cach dung: vao https://script.google.com -> Du an moi -> dan toan bo tep nay -> sua TEN_DN neu can -> chon ham lapMaDrive -> Chay (lan dau Google hoi cap quyen Drive: cho phep).
// Ket qua: tep "DRIVE ID.csv" trong MAU HOC THUE\DN-MAU\<TEN_DN>\CHUAN-HOA\00_MUC LUC (duong dan tep, ma Drive).
// Chay lai moi khi CHUAN-HOA them tep, roi nap lai CRM (bat 1900).
const TEN_DN = 'JMC';
const THU_MUC_GOC = 'MAU HOC THUE'; // thu muc trong My Drive

function con(cha, ten) { const it = cha.getFoldersByName(ten); if (!it.hasNext()) throw new Error('Khong thay thu muc: ' + ten); return it.next(); }
function lapMaDrive() {
  const goc = con(DriveApp.getRootFolder(), THU_MUC_GOC);
  const ch = con(con(con(goc, 'DN-MAU'), TEN_DN), 'CHUAN-HOA');
  const dong = ['duongDan,id'];
  const di = (f, tien) => {
    const fs = f.getFiles(); while (fs.hasNext()) { const x = fs.next(); const p = tien + x.getName(); if (p === '00_MUC LUC\\DRIVE ID.csv') continue; dong.push('"' + p.replace(/"/g, '""') + '",' + x.getId()); }
    const ds = f.getFolders(); while (ds.hasNext()) { const d = ds.next(); di(d, tien + d.getName() + '\\'); }
  };
  di(ch, '');
  const ml = ch.getFoldersByName('00_MUC LUC').hasNext() ? con(ch, '00_MUC LUC') : ch.createFolder('00_MUC LUC');
  const cu = ml.getFilesByName('DRIVE ID.csv'); while (cu.hasNext()) cu.next().setTrashed(true);
  ml.createFile('DRIVE ID.csv', '﻿' + dong.join('\r\n'), MimeType.CSV);
  Logger.log('Xong: ' + (dong.length - 1) + ' tep');
}
