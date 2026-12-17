# 托盘菜单图标 (Tray menu icons)

`*.rgba` 为 32×32 的原始 RGBA 像素字节（每张 4096 字节），直接由 `src-tauri/src/lib.rs` 的
`include_bytes!` 内嵌并用 `Image::new(bytes, 32, 32)` 构造，避免引入运行期 PNG 解码依赖。

| 文件 | 用途 | 图形 | 颜色 |
|------|------|------|------|
| `show.rgba` | 展示窗口 | 眼睛 | `#1677ff` |
| `setting.rgba` | 设置 | 齿轮 | `#1677ff` |
| `help.rgba` | 帮助 | 问号圆圈 | `#1677ff` |
| `appstore.rgba` | 应用列表 | 四宫格 | `#1677ff` |
| `theme.rgba` | 显示模式（子菜单） | 太阳 | `#1677ff` |
| `language.rgba` | 语言（子菜单） | 地球 | `#1677ff` |
| `about.rgba` | MagicTools 版本 / 关于 | 信息圆圈 | `#1677ff` |
| `quit.rgba` | 退出 | 电源开关 | `#ff4d4f` |

图标按 Ant Design Outlined 风格绘制，4 倍超采样后缩至 32×32。颜色选用 `#1677ff` / `#ff4d4f`，
在浅色与深色系统菜单上都能清晰辨认。
