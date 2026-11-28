import { createApp } from './routes.js';
import { getDbPath } from './db.js';

const PORT = Number(process.env.PORT || 3456);
const HOST = process.env.HOST || '127.0.0.1';

const { app } = createApp();

app.listen(PORT, HOST, () => {
  console.log(`[FolioDesk] 本地投资组合服务已启动: http://${HOST}:${PORT}`);
  console.log(`[FolioDesk] 本地 SQLite 数据库路径: ${getDbPath()}`);
});
