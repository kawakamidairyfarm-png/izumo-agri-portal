import { Link } from 'react-router-dom'
import { PageTitle } from '../components/PageHead'
import { ExternalLink, MessageCircle } from 'lucide-react'
import { stats } from '../lib/data'
import { LINKS } from '../lib/links'
import { PHOTOS } from '../lib/photos'

export default function About() {
  const photo = PHOTOS.about ?? PHOTOS.students
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <PageTitle shape="puddle" tone="text-leaf">牧場とこのサイトについて</PageTitle>

      <section className="mt-6">
        {photo && <img decoding="async" src={photo} alt={PHOTOS.about ? '川上哲也' : '川上牧場'} className="aspect-[4/3] w-full rounded-panel object-cover object-[center_35%]" />}
        <div className="pt-4">
          <p className="text-sm font-bold text-orange-deep">話しているのは</p>
          <h2 className="mt-1 text-2xl font-bold text-ink">川上哲也（川上牧場）</h2>
          <div className="mt-3 space-y-2 text-sm leading-relaxed text-ink">
            <p>島根県出雲市で乳牛約80頭を飼う酪農家。非農家の出身で、10歳のときにゲーム『牧場物語』をきっかけに酪農家を志し、就農しました。</p>
            <p>第31回 全農酪農経営体験発表会 優秀賞。島根県指導農業士。{stats.earliest.slice(0, 4)}年から毎朝の音声配信を続けています。</p>
            <p>研修生や高校生・中学生の受け入れ、スポットワークを通じて、これまで400人以上を牧場に迎えてきました。</p>
          </div>
          <a
            href={LINKS.home}
            target="_blank"
            rel="noreferrer"
            className="mt-4 link-more"
          >
            川上牧場のホームページを見る <ExternalLink size={14} />
          </a>
        </div>
      </section>

      <div className="mt-8 space-y-8 leading-relaxed text-ink">
        <section>
          <h2 className="h-article">何のためのサイトか</h2>
          <p className="mt-2">
            配信は毎朝の作業の合間に、研修生とのやりとり、牛の健康や飼料、経営のお金、業界の動きを酪農家自身の言葉で話したものです。
          </p>
          <p className="mt-2">
            ここではその文字起こし {stats.episodes} 本を整理し、牛乳を飲む人は「なぜ？」から、酪農を志す人は就農前に知っておきたいことから、順番に読めるようにしています。
          </p>
          <p className="mt-2">
            「乳房炎の話、前に配信でしていましたよね？」と聞かれても、どの回か渡せなかった。作った経緯は
            <a href={LINKS.noteStory} target="_blank" rel="noreferrer" className="underline decoration-orange hover:text-orange-deep">
              noteの記事「7年間話してきたことが、探せない。だから「川上牧場 酪農データバンク」を作りました」
            </a>
            に書いています。
          </p>
        </section>

        <section>
          <h2 className="h-article">どう作られているか</h2>
          <ol className="mt-2 list-decimal pl-5 space-y-1.5">
            <li>配信音声を自動文字起こしし、配信日とタイトルで索引化します。</li>
            <li>タイトルから分類・テーマ・シリーズを機械的に付与し、全配信を検索できるようにします。</li>
            <li>noteで無料公開されている記事の本文を、配信ごとの全文として取り込んでいます（現在 {stats.withText} 本。有料・メンバーシップ限定の記事は載せていません）。</li>
            <li>要約つきの回は現在 {stats.withSummary} 本。podyの記事の「まとめ」を要約として先頭に出し、うち {stats.articles} 本には要約・要点・Q&A・実体験・注意点を編集して添えています。</li>
            <li>全文検索では、文字起こしの誤変換（楽能→酪農、乳腺炎→乳房炎 など）を吸収して探せるようにしています。</li>
            <li>読まれ方を知るために、表示されたページと押されたリンクの数を数えています。名前・メールアドレス・端末を特定する情報は集めず、クッキーも使いません。</li>
          </ol>
        </section>

        <section>
          <h2 className="h-article">読むときの約束</h2>
          <ul className="mt-2 list-disc pl-5 space-y-1.5">
            <li>
              <span className="font-bold text-ink">経験と科学的根拠を分けて読む。</span> 配信は川上牧場の経験・問題意識として扱い、医学・栄養・制度の事実は最新の一次資料で確認してください。
            </li>
            <li>
              <span className="font-bold text-ink">配信日を見る。</span> 価格、制度、製品の仕様は変わります。古い回の数字はその時点の話です。
            </li>
            <li>
              <span className="font-bold text-ink">逐語引用は原文で確認する。</span> 文字起こしは発言の厳密な記録ではありません。引用する場合は配信本体で確認してください。
            </li>
          </ul>
        </section>

        <section>
          <h2 className="h-article">配信を聴く・読む</h2>
          <ul className="mt-2 space-y-1.5">
            <li>
              音声配信：
              <a className="underline decoration-orange hover:text-orange-deep" href={LINKS.pody} target="_blank" rel="noreferrer">
                Pody
              </a>
            </li>
            <li>
              本：
              <a className="underline decoration-orange hover:text-orange-deep" href={LINKS.kindle} target="_blank" rel="noreferrer">
                Kindle『酪農未経験者のために』
              </a>
              ／ メール：
              <a className="underline decoration-orange hover:text-orange-deep" href={LINKS.newsletter} target="_blank" rel="noreferrer">
                無料メルマガ
              </a>
            </li>
            <li>
              記事：
              <a className="underline decoration-orange hover:text-orange-deep" href={LINKS.note} target="_blank" rel="noreferrer">
                note
              </a>
              ／ 数字まで読める
              <a className="underline decoration-orange hover:text-orange-deep" href={LINKS.noteSubscribe} target="_blank" rel="noreferrer">
                noteのメンバーシップ
              </a>
            </li>
          </ul>
        </section>

        <section id="farmers" className="sheet">
          <h2 className="h-article">酪農家・牧場の方へ</h2>
          <p className="mt-2">
            牧場の人手・仕組み・AI活用の相談は、noteのメンバーシップで受けています。配信で話している「酪農DX」「タイミー活用」「AIで牛群の数字を読む」を、自分の牧場に当てはめる伴走です。まず月1回の面談から始めて、数字を毎月見ていく段階でFarmEchoに進む、という順番を想定しています。
          </p>
          <ul className="mt-3 space-y-3">
            <li>
              <p><span className="font-bold text-ink">酪農DX・タイミー活用 伴走サポート</span> 月額 10,000円</p>
              <p className="text-sm text-ink-soft">月1回の個別オンライン面談。求人票の改善やAIでのマニュアル作成を一緒に進めます（川上牧場ではタイミーのGood率98%）。 <a href={LINKS.notePlanBanso} target="_blank" rel="noreferrer" className="text-orange-deep underline decoration-orange underline-offset-4 hover:text-ink">記事を読む</a></p>
            </li>
            <li>
              <p><span className="font-bold text-ink">FarmEcho ライトプラン</span> 月額 30,000円・定員10牧場</p>
              <p className="text-sm text-ink-soft">乳成分・牛の状態・給餌設計を月3件まで分析してPDFレポートに。LINE相談とZoomの枠つき。 <a href={LINKS.notePlanFarmEcho} target="_blank" rel="noreferrer" className="text-orange-deep underline decoration-orange underline-offset-4 hover:text-ink">記事を読む</a></p>
            </li>
            <li>
              <p><span className="font-bold text-ink">FarmEcho プロプラン</span> 月額 50,000円・定員5牧場</p>
              <p className="text-sm text-ink-soft">ChatGPT分析にオーダーメイドの助言を添えて、月5件までのヒアリングレポート。LINE・メールは随時、月1回30分のZoom。 <a href={LINKS.notePlanFarmEcho} target="_blank" rel="noreferrer" className="text-orange-deep underline decoration-orange underline-offset-4 hover:text-ink">記事を読む</a></p>
            </li>
          </ul>
          <p className="mt-3 text-sm text-ink-soft">申込はnoteのメンバーシップページから。どのプランが合うか迷う方は、先に公式LINEで状況を送ってください。</p>
          <p className="mt-2 text-sm text-ink-soft">
            企業・研究機関・メディアの方からのご相談（専門家インタビュー、取材、新規事業の伴走）は
            <Link to="/expert" className="underline decoration-orange underline-offset-4 hover:text-orange-deep"> 企業・研究・メディアの方へ </Link>
            をご覧ください。
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a href={LINKS.noteSubscribe} target="_blank" rel="noreferrer" className="btn-primary">
              プランを見る（note）
            </a>
            <a href={LINKS.line} target="_blank" rel="noreferrer" className="tap text-sm font-bold text-orange-deep underline decoration-orange underline-offset-4 hover:text-ink">
              LINEで相談する
            </a>
          </div>
        </section>

        <section className="bg-sky-pale panel">
          <h2 className="h-article">質問・研修・見学・取材</h2>
          <p className="mt-2">研修生の受け入れ、見学、学校・自治体向けの教材利用（<Link to="/for-schools" className="underline decoration-orange underline-offset-4 hover:text-orange-deep">学校の先生・栄養士の方へ</Link>）、講演・執筆・取材のご相談は、公式LINEから気軽に送ってください。研修生の募集要項は牧場の公式サイトにあります。</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a href={LINKS.line} target="_blank" rel="noreferrer" className="btn-line">
              <MessageCircle size={18} /> LINEで質問する
            </a>
            <a href={LINKS.recruit} target="_blank" rel="noreferrer" className="tap text-sm font-bold text-orange-deep underline decoration-orange underline-offset-4 hover:text-ink">
              研修生募集ページを見る
            </a>
          </div>
        </section>
      </div>
    </div>
  )
}
