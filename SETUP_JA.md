# Claudcord (claude-code-discord) ローカルセットアップガイド

Discord上でClaude Codeを実行できるボットです。

## 必要なもの

- **Deno** (JavaScriptランタイム)
- **Claude CLI** (Anthropic公式ツール)
- **Discord Bot Token** と **Application ID**

---

## セットアップ手順

### 1. Denoのインストール

```bash
# Linux/macOS
curl -fsSL https://deno.land/install.sh | sh

# Windows (PowerShell)
irm https://deno.land/install.ps1 | iex
```

### 2. Claude CLIのインストールとログイン

```bash
npm install -g @anthropic-ai/claude-code
claude /login
```

### 3. Discord Botの作成

1. [Discord Developer Portal](https://discord.com/developers/applications) にアクセス
2. **New Application** をクリックしてアプリを作成
3. **General Information** から **Application ID** をコピー
4. **Bot** セクションで **Add Bot** をクリック
5. **Token** の **Copy** をクリックしてトークンを保存

### 4. Botをサーバーに招待

1. **OAuth2** > **URL Generator** に移動
2. **Scopes** で以下を選択:
   - `bot`
   - `applications.commands`
3. **Bot Permissions** で以下を選択:
   - Send Messages
   - Use Slash Commands
   - Read Message History
   - Embed Links
4. 生成されたURLをブラウザで開き、サーバーに招待

### 5. 環境変数の設定

```bash
# .env.example を .env にコピー
cp .env.example .env

# .env ファイルを編集して値を入力
```

または直接環境変数を設定:

```bash
# Linux/macOS
export DISCORD_TOKEN="your-discord-bot-token"
export APPLICATION_ID="your-discord-app-id"

# Windows (PowerShell)
$env:DISCORD_TOKEN = "your-discord-bot-token"
$env:APPLICATION_ID = "your-discord-app-id"
```

### 6. Botの起動

```bash
# 基本起動
deno run --allow-all index.ts

# 開発モード（ファイル変更を監視）
deno run --allow-all index.ts --watch

# 通知付き起動（Claudeが完了したらDiscordで通知）
deno run --allow-all index.ts --user-id YOUR_DISCORD_USER_ID
```

---

## 主なコマンド

| コマンド | 説明 |
|---------|------|
| `/claude` | Claudeにプロンプトを送信 |
| `/continue` | 前の会話を続ける |
| `/git` | Gitコマンドを実行 |
| `/shell` | シェルコマンドを実行 |
| `/status` | ボットの状態を確認 |
| `/help` | ヘルプを表示 |

---

## トラブルシューティング

### "not a git directory" エラー

```bash
git init
```

### Denoのパスが見つからない

```bash
# パスを追加（bash/zsh）
export PATH="$HOME/.deno/bin:$PATH"
```

---

## 詳細情報

- [README.md](./README.md) - 英語版ドキュメント
- [Discord Developer Portal](https://discord.com/developers/applications)
- [Deno公式サイト](https://deno.com/)
