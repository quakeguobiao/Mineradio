# Subsonic 支持

启动 Mineradio 前设置环境变量：

```powershell
$env:SUBSONIC_URL = "https://music.example.com"
$env:SUBSONIC_USERNAME = "your_user"
$env:SUBSONIC_PASSWORD = "your_password"
npm start
```

也支持预生成 token：

```powershell
$env:SUBSONIC_URL = "https://music.example.com"
$env:SUBSONIC_USERNAME = "your_user"
$env:SUBSONIC_SALT = "your_salt"
$env:SUBSONIC_TOKEN = "md5(password + salt)"
npm start
```

当前接入范围：搜索歌曲、读取 Subsonic 歌单、载入歌单曲目、播放 `/rest/stream.view`、读取封面。暂未做 Mineradio 内配置页、写入 Subsonic 歌单、Subsonic 红心同步和歌手主页。
