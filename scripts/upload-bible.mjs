import https from 'https'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

// 영어 책이름 → book_id 매핑 (개역개정 순서)
const BOOK_MAP = {
  'Genesis': 1, 'Exodus': 2, 'Leviticus': 3, 'Numbers': 4, 'Deuteronomy': 5,
  'Joshua': 6, 'Judges': 7, 'Ruth': 8, '1Samuel': 9, '2Samuel': 10,
  '1Kings': 11, '2Kings': 12, '1Chronicles': 13, '2Chronicles': 14,
  'Ezra': 15, 'Nehemiah': 16, 'Esther': 17, 'Job': 18, 'Psalms': 19,
  'Proverbs': 20, 'Ecclesiastes': 21, 'SongofSongs': 22, 'SongofSolomon': 22, 'Isaiah': 23,
  'Jeremiah': 24, 'Lamentations': 25, 'Ezekiel': 26, 'Daniel': 27,
  'Hosea': 28, 'Joel': 29, 'Amos': 30, 'Obadiah': 31, 'Jonah': 32,
  'Micah': 33, 'Nahum': 34, 'Habakkuk': 35, 'Zephaniah': 36,
  'Haggai': 37, 'Zechariah': 38, 'Malachi': 39,
  'Matthew': 40, 'Mark': 41, 'Luke': 42, 'John': 43, 'Acts': 44,
  'Romans': 45, '1Corinthians': 46, '2Corinthians': 47, 'Galatians': 48,
  'Ephesians': 49, 'Philippians': 50, 'Colossians': 51,
  '1Thessalonians': 52, '2Thessalonians': 53, '1Timothy': 54,
  '2Timothy': 55, 'Titus': 56, 'Philemon': 57, 'Hebrews': 58,
  'James': 59, '1Peter': 60, '2Peter': 61, '1John': 62,
  '2John': 63, '3John': 64, 'Jude': 65, 'Revelation': 66,
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => resolve(JSON.parse(data)))
      res.on('error', reject)
    }).on('error', reject)
  })
}

async function supabaseInsert(rows) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(rows)
    const options = {
      hostname: 'zmjfsdjslkntxfzezygc.supabase.co',
      path: '/rest/v1/verses',
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=ignore-duplicates',
        'Content-Length': Buffer.byteLength(body),
      },
    }
    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) resolve(data)
        else reject(new Error(`HTTP ${res.statusCode}: ${data}`))
      })
    })
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}

async function main() {
  console.log('📖 한국어 성경 데이터 다운로드 중...')
  const bible = await fetchJson(
    'https://raw.githubusercontent.com/bluesaurel/Korean-Bible-1961-KRV/main/bible_1961_krv.json'
  )
  console.log(`✅ ${bible.length}권 로드 완료`)

  let totalVerses = 0
  let uploaded = 0
  let skipped = 0

  for (const book of bible) {
    const bookId = BOOK_MAP[book.book]
    if (!bookId) {
      console.warn(`⚠️  매핑 없음: ${book.book}`)
      skipped++
      continue
    }

    const rows = []
    for (const ch of book.chapters) {
      for (const v of ch.verses) {
        rows.push({
          book_id: bookId,
          chapter: ch.chapter,
          verse: v.verse,
          text: v.text,
        })
        totalVerses++
      }
    }

    // 배치로 업로드 (500개씩)
    const BATCH = 500
    for (let i = 0; i < rows.length; i += BATCH) {
      await supabaseInsert(rows.slice(i, i + BATCH))
    }

    uploaded++
    process.stdout.write(`\r📤 업로드: ${uploaded}/66권 (${totalVerses.toLocaleString()}절)`)
  }

  console.log(`\n✅ 완료! 총 ${totalVerses.toLocaleString()}절 업로드`)
}

main().catch(console.error)
