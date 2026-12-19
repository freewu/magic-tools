import { createLangPack } from '../../lib/ui-lang';

const { pack, u, uT } = createLangPack('Fstab 產生與校驗', 'Fstab Generator & Validator', {
  'Fstab 生成与校验': ['Fstab 產生與校驗', 'Fstab generator & validator'],
  '编辑 /etc/fstab 条目并实时校验，也可粘贴现有 fstab 内容进行语法与组合检查': ['編輯 /etc/fstab 項目並即時校驗，也可貼上現有 fstab 內容進行語法與組合檢查', 'Edit /etc/fstab entries with live validation, or paste an existing fstab to check syntax and combinations'],
  '加载模板（会替换当前列表）': ['載入範本（會替換目前清單）', 'Load template (replaces current list)'],
  '系统盘（ext4）': ['系統碟（ext4）', 'System disk (ext4)'],
  '数据盘（ext4）': ['資料碟（ext4）', 'Data disk (ext4)'],
  'NFS 挂载': ['NFS 掛載', 'NFS mount'],
  'tmpfs': ['tmpfs', 'tmpfs'],
  'bind 挂载': ['bind 掛載', 'Bind mount'],
  '清空列表': ['清除清單', 'Clear list'],
  '条目': ['項目', 'Entries'],
  '共 {n} 条': ['共 {n} 條', '{n} entries'],
  '添加条目': ['新增項目', 'Add entry'],
  '设备（UUID= / LABEL= / 设备路径）': ['裝置（UUID= / LABEL= / 裝置路徑）', 'Device (UUID= / LABEL= / device path)'],
  '挂载点': ['掛載點', 'Mount point'],
  '选项': ['選項', 'Options'],
  '发现 {n} 个错误': ['發現 {n} 個錯誤', '{n} errors'],
  '发现 {n} 条建议': ['發現 {n} 條建議', '{n} suggestions'],
  '复制': ['複製', 'Copy'],
  '复制命令': ['複製指令', 'Copy commands'],
  '已复制': ['已複製', 'Copied'],
  '生效与验证命令': ['生效與驗證指令', 'Apply and verify commands'],
  '先逐条 mount / swapon 确认只影响当前会话，确认无误再写入 /etc/fstab 并执行 mount -a 与 findmnt --verify。': ['先逐條 mount / swapon 確認只影響目前工作階段，確認無誤再寫入 /etc/fstab 並執行 mount -a 與 findmnt --verify。', 'Test each mount / swapon for the current session first, then write /etc/fstab and run mount -a with findmnt --verify.'],
});
export default pack;
export { u, uT };
