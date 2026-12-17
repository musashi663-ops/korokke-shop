# korokke-shop
練習用の架空のコロッケ屋「コロッケ専門店 ほくほく堂」のホームページです。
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

## しくみ
- HTML・CSS・JavaScript だけの静的サイトです（サーバーなし）。
- 予約やカードのデータは、そのブラウザの `localStorage` にだけ保存します。ほかの端末とは共有されません。
- ポイントのルール（見本）: コロッケ1個につき1ポイント、10ポイントでコロッケ1個無料。登録時に1ポイント。
- QRコードは [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)（MIT License）を `js/vendor/qrcode.js` に同梱して使っています。

## 手元で見るには
```
python3 -m http.server 8000
```
を実行して、ブラウザで http://localhost:8000/ を開きます。
