const axios = require("axios");

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36";
const HDR = {
  "User-Agent": UA,
  Referer: "https://music.163.com/",
  Origin: "https://music.163.com",
  Cookie: "os=pc; appver=2.9.7; osver=Microsoft-Windows-10; channel=netease;"
};
const QUALITY_BR = { low: 96000, standard: 128000, high: 192000, super: 320000 };

function toItem(s) {
  return {
    id: String(s.id),
    title: s.name,
    artist: (s.artists || s.ar || []).map(function (a) { return a.name; }).join(" / "),
    album: (s.album && s.album.name) || (s.al && s.al.name) || "",
    artwork: (s.album && s.album.picUrl) || (s.al && s.al.picUrl) || "",
    duration: s.duration || s.dt || 0,
    platform: "netease"
  };
}

async function search(query, page, type) {
  if (type && type !== "music") return { isEnd: true, data: [] };
  const offset = ((page || 1) - 1) * 30;
  const res = await axios.get(
    "https://music.163.com/api/search/get?s=" + encodeURIComponent(query) + "&type=1&limit=30&offset=" + offset,
    { headers: HDR, timeout: 15000 }
  );
  const songs = (res.data && res.data.result && res.data.result.songs) || [];
  return { isEnd: songs.length < 30, data: songs.map(toItem) };
}

async function getMediaSource(musicItem, quality) {
  const id = String(musicItem.id).replace(/^netease_/, "");
  const br = QUALITY_BR[quality] || 128000;
  let url = "";
  try {
    const res = await axios.get(
      "https://music.163.com/api/song/enhance/player/url?ids=[" + id + "]&br=" + br,
      { headers: HDR, timeout: 15000 }
    );
    url = (res.data && res.data.data && res.data.data[0] && res.data.data[0].url) || "";
  } catch (e) {}
  if (!url) url = "https://music.163.com/song/media/outer/url?id=" + id + ".mp3";
  return {
    url: url,
    quality: quality || "standard",
    headers: { "User-Agent": UA, Referer: "https://music.163.com/" }
  };
}

async function getLyric(musicItem) {
  const id = String(musicItem.id).replace(/^netease_/, "");
  const res = await axios.get(
    "https://music.163.com/api/song/lyric?os=pc&id=" + id + "&lv=-1&kv=-1&tv=-1",
    { headers: HDR, timeout: 15000 }
  );
  const lrc = res.data && res.data.lrc && res.data.lrc.lyric;
  const tlrc = res.data && res.data.tlyric && res.data.tlyric.lyric;
  return { rawLrc: lrc || "", translation: tlrc || undefined };
}

async function getTopLists() {
  const res = await axios.get("https://music.163.com/api/playlist/detail?id=3778678", { headers: HDR, timeout: 15000 });
  return [{ title: "热歌榜", data: [{ id: "3778678", title: "网易云热歌榜", coverImg: "", description: "" }] }];
}

async function getTopListDetail(topListItem) {
  const res = await axios.get("https://music.163.com/api/v6/playlist/detail?id=" + topListItem.id, { headers: HDR, timeout: 15000 });
  const tracks = (res.data && res.data.playlist && res.data.playlist.tracks) || [];
  return { isEnd: true, musicList: tracks.map(toItem) };
}

module.exports = {
  platform: "netease",
  version: "1.0.0",
  name: "网易云音乐（直连版）",
  author: "富江",
  description: "官方接口直取，免 Cookie 可播免费曲目；VIP/版权曲目只出 30 秒或失败",
  srcUrl: "",
  primaryKey: ["id"],
  supportedSearchType: ["music"],
  hints: {
    search: ["直连网易云官方搜索接口，30 条/页"],
    getMediaSource: ["优先官方 player/url（128~320k），失败回落 outer 外链条", "VIP 独占曲目官方不放链，这类歌换源听"]
  },
  search: search,
  getMediaSource: getMediaSource,
  getLyric: getLyric,
  getTopLists: getTopLists,
  getTopListDetail: getTopListDetail
};
