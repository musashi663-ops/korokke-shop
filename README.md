# korokke-shop
練習用の架空のコロッケ屋「ばぁばのコロッケ屋」のホームページです。
**店名・住所・電話番号はすべて架空です。**

公開アドレス（GitHub Pages）: https://musashi663-ops.github.io/korokke-shop/

## ページ
| ファイル | 内容 |
| --- | --- |
| `index.html` | トップ。今日の揚げたて時間、場所と営業時間、メニュー、このサイトのQRコード |
| `reserve.html` | 予約・取り置き（入力 → 確認 → 完了） |
| `card-new.html` | ポイントカード新規作成（カード番号を発行） |
| `card-login.html` | カード番号の入力 |
| `card.html` | ポイント確認（登録内容、今のポイント、無料まであと何ポイントか、カード番号のQRコード） |

## お店の設定（すべて架空）
- 営業時間: 10:00〜19:00（定休日: 毎週水曜日）。`js/common.js` の `SHOP` で決めています。
- 予約・取り置きの受け取り時間: 10:00〜19:00 の30分おき。

## しくみ
- HTML・CSS・JavaScript だけの静的サイトです（サーバーなし）。
- 予約やカードのデータは、そのブラウザの `localStorage` にだけ保存します。ほかの端末とは共有されません。
- ポイントのルール（見本）: コロッケ1個につき1ポイント、10ポイントでコロッケ1個無料。登録時に1ポイント。
- QRコードは [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)（MIT License）を `js/vendor/qrcode.js` に同梱して使っています。

## トップの木の看板
- 看板は `index.html` の中の SVG で描いています。木目は **SVG のノイズ（feTurbulence）** で描いたもので、写真は使っていません。
  （CC0 の木目写真をこの作業環境に取りこめなかったため、代わりの方法にしました。）
- 看板の字のフォント: [Hachi Maru Pop](https://fonts.google.com/specimen/Hachi+Maru+Pop)（Google Fonts、SIL Open Font License 1.1）。ページを開いたときに Google Fonts から読みこみます。
- 店名は、5歳の子が書いたように見せるため、`js/signboard.js` が1文字ずつ分けて、傾き（±11度）・上下のずれ（±4px）・大きさ（0.85〜1.15倍）をばらばらにしています。乱数は種（seed）を決めた並びなので、毎回同じ形になります。
- 季節・イベントの飾りは `js/signboard.js` が、開いた日の日付（日本時間）で自動で切り替えます。
  - 季節: 春3〜5月 桜の花びら／夏6〜8月 青葉／秋9〜11月 紅葉といちょう／冬12〜2月 椿と雪
  - イベント（その期間は季節の代わり）: お正月12/26〜1/1、節分1/27〜2/3、ひな祭り2/24〜3/3、花見3/25〜4/1、こどもの日4/28〜5/5、七夕6/30〜7/7、ハロウィン10/24〜10/31、クリスマス12/18〜12/25
  - 確認用: アドレスの後ろに `?date=2027-04-01` のように付けると、その日の飾りで表示します。

## 今日の揚げたて時間（黒板）
- トップの「今日の揚げたて時間」は、木の枠の黒板風です。チョークの字は [Yomogi](https://fonts.google.com/specimen/Yomogi)（Google Fonts、SIL Open Font License 1.1）。
- 揚げたての時間は 10:00／12:00／14:00／16:00／18:00（2時間おき。開店の10:00から。`js/common.js` の `FRY_TIMES`）。予約ページの「★揚げたて」の印もこの時間を使います。
- ページを開いた時刻で、過ぎた時間にはレ点、次の時間には矢印と丸が付きます。
- 確認用: アドレスの後ろに `?time=14:30` のように付けると、その時刻として表示します（例: `?time=09:30`、`?time=18:30`）。

## 写真の出典
- トップの看板の後ろの田んぼの写真（季節で切りかえ）: `images/spring.webp`（3〜5月）、`images/summer.webp`（6〜8月）、`images/autumn.webp`（9〜11月）、`images/winter.webp`（12〜2月）
  - ぱくたそ（Yukillow）の写真をAIで季節に加工
  - 出典: [ぱくたそ（www.pakutaso.com）](https://www.pakutaso.com/)
  - もとの写真のページ: https://www.pakutaso.com/en/20221211355post-44304.html （撮影: Yukillow）
  - 確認用: アドレスの後ろに `?date=2027-04-10` のように付けると、その日の季節の背景で表示します（看板の飾りと同じしくみ。例: `?date=2027-08-01`、`?date=2027-10-10`、`?date=2027-02-10`）。
- トップの「孫たちの『いつか』から生まれたお店」の枠のコロッケの写真: `images/taifu-korokke0I9A0011_TP_V_edited.jpg`
  - 出典: [ぱくたそ（www.pakutaso.com）](https://www.pakutaso.com/)
  - 写真のページ: https://www.pakutaso.com/20160817235post-8738.html （撮影: susi-paku）
- ぱくたその利用規約にそって、サイトのフッター（一番下）にもクレジットとリンクを入れています。

## 手元で見るには
```
python3 -m http.server 8000
```
を実行して、ブラウザで http://localhost:8000/ を開きます。
