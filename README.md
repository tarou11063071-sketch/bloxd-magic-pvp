# 特殊・魔法PvP (Bloxd.io World Code)

10タイプ・6ステータス500pt配分・5枠ホットバー・ランク制(C/B/A/S/SS)の技エンジンを持つ Bloxd.io 用アクションPvP。

## 使い方

```bash
node build.js      # dist_world_code.js を生成し、構文チェックとスモークテストを実行
```

生成された `dist_world_code.js` を Bloxd.io の World Code にそのまま貼り付けます。

- ホットバー 1〜5 = 技（選んで右クリック）/ **B キー = ステータス配分・技の編成・タイプ変更**（ロビーで）/ チャット `!help`
- ロビー（安全地帯）から橋を渡るとアリーナ（10タイプのダミー + CPUモブ）

開発者向けの詳細（構成・API制約・メッシュ上限対策・技の追加方法）は [CLAUDE.md](CLAUDE.md) を参照。
