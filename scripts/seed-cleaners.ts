/**
 * Pure Vista — Cleaner Seed Script
 * 建立 5 位清潔師 + 各種服務方案 + 可用時段
 * 使用 Supabase Admin API (Service Role Key)
 */

const SUPABASE_URL = 'https://rdurodqtbromuphaiwcw.supabase.co'
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJkdXJvZHF0YnJvbXVwaGFpd2N3Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MjQzMzMyMSwiZXhwIjoyMDg4MDA5MzIxfQ.GPpFQYT90siYuxXj09FkXny7XAgFlv_jB1yHvdrpRCM'

const headers = {
  'apikey': SERVICE_ROLE_KEY,
  'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
  'Content-Type': 'application/json',
}

// ─── 種子資料 ──────────────────────────────────────────────────────────────

const cleanersData = [
  {
    email: 'linmeiling@purevista.test',
    password: 'PureVista2026!',
    fullName: '林美玲',
    phone: '0912-345-678',
    displayName: '美玲清潔',
    bio: '擁有 8 年居家清潔經驗，專精冷氣清洗。使用環保清潔劑，讓您的家煥然一新。曾服務 300+ 個家庭，客戶滿意度 98%。',
    city: '台北市',
    district: '大安區',
    // days: 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat, 0=Sun
    availabilityDays: [1, 2, 3, 4, 5],
    services: [
      {
        categorySlug: 'home-cleaning',
        title: '居家基礎清潔',
        description: '全屋除塵、地板清潔、浴廁刷洗、廚房油污清除。適合日常維護，讓居家保持整潔舒適。',
        durationHours: 3,
        pricePerSession: 1500,
        minAreaSqm: 20,
        maxAreaSqm: 35,
      },
      {
        categorySlug: 'home-cleaning',
        title: '居家深度清潔',
        description: '基礎清潔 + 冰箱內部擦拭、窗框清潔、床底除塵、家電外觀擦拭。徹底清潔每個角落。',
        durationHours: 5,
        pricePerSession: 2800,
        minAreaSqm: 25,
        maxAreaSqm: 50,
      },
      {
        categorySlug: 'ac-cleaning',
        title: '冷氣標準清洗',
        description: '清洗濾網、蒸發器、出風口，改善冷房效率，預防細菌滋生。1台冷氣含工資耗材。',
        durationHours: 1.5,
        pricePerSession: 1200,
      },
      {
        categorySlug: 'ac-cleaning',
        title: '冷氣深度清洗',
        description: '含藥劑高壓噴洗，清除黴菌、灰塵、過敏原。適合久未清洗或有異味的冷氣。1台含工資耗材。',
        durationHours: 2.5,
        pricePerSession: 2000,
      },
    ],
  },
  {
    email: 'chendawei@purevista.test',
    password: 'PureVista2026!',
    fullName: '陳大偉',
    phone: '0923-456-789',
    displayName: '大偉商辦清潔',
    bio: '專業辦公室及商業空間清潔達 10 年，熟悉各種商業地毯、大理石地板保養。有保密協議，確保客戶資料安全。',
    city: '台北市',
    district: '信義區',
    availabilityDays: [2, 3, 4, 5, 6],
    services: [
      {
        categorySlug: 'office-cleaning',
        title: '辦公室日常清潔',
        description: '辦公桌面、會議室、茶水間、廁所清潔，維持辦公環境整潔。適合每週定期服務。',
        durationHours: 3,
        pricePerSession: 2000,
        minAreaSqm: 30,
        maxAreaSqm: 60,
      },
      {
        categorySlug: 'office-cleaning',
        title: '辦公室深度清潔',
        description: '全方位深度清潔含地毯吸塵除污、玻璃擦拭、燈具除塵、隔間清潔。適合季度或年度大掃除。',
        durationHours: 6,
        pricePerSession: 3500,
        minAreaSqm: 40,
        maxAreaSqm: 100,
      },
      {
        categorySlug: 'move-cleaning',
        title: '搬家清潔（完整版）',
        description: '搬入搬出全屋清潔，含廚房爐台、浴室磁磚縫隙、全屋門窗、頂天立地清潔。含所有耗材。',
        durationHours: 8,
        pricePerSession: 4500,
        minAreaSqm: 30,
        maxAreaSqm: 80,
      },
      {
        categorySlug: 'deep-cleaning',
        title: '廚房深度清潔',
        description: '專項清潔廚房油煙機、爐台、磁磚縫、水槽、廚具面板，使用專業去油劑徹底去污。',
        durationHours: 3,
        pricePerSession: 2500,
      },
    ],
  },
  {
    email: 'zhangxiaoyu@purevista.test',
    password: 'PureVista2026!',
    fullName: '張小雨',
    phone: '0934-567-890',
    displayName: '小雨清潔工作室',
    bio: '新北在地清潔師，親切負責，服務彈性。擅長玻璃擦拭和高處清潔，採用無毒清潔劑，對兒童寵物安全無害。',
    city: '新北市',
    district: '板橋區',
    availabilityDays: [1, 2, 3, 4, 5, 6],
    services: [
      {
        categorySlug: 'home-cleaning',
        title: '基礎清潔方案',
        description: '地板拖拭、衛浴清潔、廚房基礎清潔、各房間除塵整理。2小時快速到位。',
        durationHours: 2,
        pricePerSession: 1200,
        minAreaSqm: 15,
        maxAreaSqm: 25,
      },
      {
        categorySlug: 'home-cleaning',
        title: '進階清潔方案',
        description: '基礎清潔 + 窗戶外側、廚房瓦斯爐清潔、冰箱外部、全室吸塵拖地。4小時深度清潔。',
        durationHours: 4,
        pricePerSession: 2500,
        minAreaSqm: 25,
        maxAreaSqm: 50,
      },
      {
        categorySlug: 'window-cleaning',
        title: '全屋玻璃擦拭',
        description: '室內外玻璃、紗窗、窗框全面擦拭，使用專業刮刀，讓玻璃晶瑩剔透，明亮又省電。',
        durationHours: 2,
        pricePerSession: 1000,
      },
      {
        categorySlug: 'home-cleaning',
        title: '全屋大掃除',
        description: '一次包辦全屋，從天花板到地板徹底清潔。含廚房、浴室、所有臥室、客廳、陽台。',
        durationHours: 8,
        pricePerSession: 5000,
        minAreaSqm: 40,
        maxAreaSqm: 80,
      },
    ],
  },
  {
    email: 'wangshufen@purevista.test',
    password: 'PureVista2026!',
    fullName: '王淑芬',
    phone: '0945-678-901',
    displayName: '淑芬居家清潔',
    bio: '15年居家清潔經驗，老客戶持續支持。按時數計費，彈性調整服務內容，提供最貼心的到府服務。中正、萬華區優先服務。',
    city: '台北市',
    district: '中正區',
    availabilityDays: [1, 2, 3, 4, 5, 6, 0],
    services: [
      {
        categorySlug: 'home-cleaning',
        title: '1小時快速整理',
        description: '針對局部空間快速清潔，適合定期維護。廚房、浴室或客廳任選一區。',
        durationHours: 1,
        pricePerSession: 600,
      },
      {
        categorySlug: 'home-cleaning',
        title: '2小時基礎清潔',
        description: '基本清潔服務，含浴廁刷洗、廚房清潔、地板掃拖、各區除塵。適合小坪數住宅。',
        durationHours: 2,
        pricePerSession: 1100,
        minAreaSqm: 10,
        maxAreaSqm: 20,
      },
      {
        categorySlug: 'home-cleaning',
        title: '4小時半日清潔',
        description: '中等規模清潔，含全室除塵、廚房爐台、衛浴刷洗、地板清潔、窗台擦拭。',
        durationHours: 4,
        pricePerSession: 2000,
        minAreaSqm: 20,
        maxAreaSqm: 40,
      },
      {
        categorySlug: 'home-cleaning',
        title: '7小時全日清潔',
        description: '最完整的清潔方案，全屋翻新式大掃除，讓家恢復如新。適合大坪數或久未清潔的住宅。',
        durationHours: 7,
        pricePerSession: 3500,
        minAreaSqm: 40,
        maxAreaSqm: 80,
      },
    ],
  },
  {
    email: 'lijianming@purevista.test',
    password: 'PureVista2026!',
    fullName: '李建明',
    phone: '0956-789-012',
    displayName: '建明深度清潔',
    bio: '專業深度清潔與搬家清潔，12年工作經驗。擅長頑固污垢處理、磁磚除垢、黴菌清除。帶領兩人小組，效率雙倍。',
    city: '台北市',
    district: '松山區',
    availabilityDays: [3, 4, 5, 6, 0],
    services: [
      {
        categorySlug: 'move-cleaning',
        title: '搬入清潔',
        description: '新居入住前全面消毒清潔，確保無灰塵、無異味。含廚房浴廁深洗、全室擦拭。帶隊 2 人合作。',
        durationHours: 6,
        pricePerSession: 3800,
        minAreaSqm: 30,
        maxAreaSqm: 70,
      },
      {
        categorySlug: 'move-cleaning',
        title: '搬出清潔',
        description: '租屋期滿退租前全面清潔，協助順利退押金。符合房東要求標準，帶隊 2 人合作。',
        durationHours: 6,
        pricePerSession: 3500,
        minAreaSqm: 25,
        maxAreaSqm: 60,
      },
      {
        categorySlug: 'deep-cleaning',
        title: '浴室深度除霉',
        description: '針對浴室磁磚縫、矽利康、蓮蓬頭水垢、排水孔徹底清潔除霉，使用專業去霉劑。',
        durationHours: 2,
        pricePerSession: 1800,
      },
      {
        categorySlug: 'deep-cleaning',
        title: '廚房油煙深度清潔',
        description: '油煙機拆洗、爐台深洗、磁磚除垢、排油煙管清潔。還給您一個油光鋥亮的廚房。',
        durationHours: 3,
        pricePerSession: 2200,
      },
    ],
  },
]

// ─── Helper Functions ──────────────────────────────────────────────────────

async function supabaseFetch(path: string, options: RequestInit = {}) {
  const url = path.startsWith('http') ? path : `${SUPABASE_URL}${path}`
  const res = await fetch(url, {
    ...options,
    headers: { ...headers, ...(options.headers || {}) },
  })
  const text = await res.text()
  try {
    return { ok: res.ok, status: res.status, data: JSON.parse(text) }
  } catch {
    return { ok: res.ok, status: res.status, data: text }
  }
}

async function createAuthUser(email: string, password: string, fullName: string) {
  const res = await supabaseFetch('/auth/v1/admin/users', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    }),
  })
  if (!res.ok) {
    // Check if already exists
    if (typeof res.data === 'object' && res.data?.message?.includes('already registered')) {
      console.log(`  ↩ ${email} 已存在，查詢現有 ID`)
      return null // will need to find existing
    }
    console.error(`  ✗ 建立 auth user 失敗:`, res.data)
    return null
  }
  return res.data as { id: string }
}

async function findUserByEmail(email: string) {
  const res = await supabaseFetch(`/auth/v1/admin/users?email=${encodeURIComponent(email)}&page=1&per_page=1`)
  if (res.ok && Array.isArray(res.data?.users) && res.data.users.length > 0) {
    return res.data.users[0] as { id: string }
  }
  return null
}

async function upsertProfile(userId: string, email: string, fullName: string, phone: string) {
  const res = await supabaseFetch('/rest/v1/profiles', {
    method: 'POST',
    headers: { 'Prefer': 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({
      id: userId,
      email,
      full_name: fullName,
      phone,
      role: 'cleaner',
    }),
  })
  if (!res.ok) console.error(`  ✗ upsert profile 失敗:`, res.data)
  return res.ok
}

async function upsertCleaner(profileId: string, data: {
  displayName: string
  bio: string
  city: string
  district: string
}) {
  // Check if cleaner already exists
  const check = await supabaseFetch(`/rest/v1/cleaners?profile_id=eq.${profileId}&select=id`)
  if (check.ok && Array.isArray(check.data) && check.data.length > 0) {
    const id = check.data[0].id
    console.log(`  ↩ cleaner 已存在 (id=${id})`)
    // Update to approved
    await supabaseFetch(`/rest/v1/cleaners?id=eq.${id}`, {
      method: 'PATCH',
      headers: { 'Prefer': 'return=minimal' },
      body: JSON.stringify({ status: 'approved', approved_at: new Date().toISOString() }),
    })
    return id
  }

  const res = await supabaseFetch('/rest/v1/cleaners', {
    method: 'POST',
    headers: { 'Prefer': 'return=representation' },
    body: JSON.stringify({
      profile_id: profileId,
      display_name: data.displayName,
      bio: data.bio,
      city: data.city,
      district: data.district,
      status: 'approved',
      approved_at: new Date().toISOString(),
    }),
  })
  if (!res.ok) {
    console.error(`  ✗ 建立 cleaner 失敗:`, res.data)
    return null
  }
  return Array.isArray(res.data) ? res.data[0].id : res.data.id
}

async function getCategories(): Promise<Record<string, string>> {
  const res = await supabaseFetch('/rest/v1/categories?select=id,slug')
  if (!res.ok || !Array.isArray(res.data)) return {}
  const map: Record<string, string> = {}
  for (const cat of res.data) map[cat.slug] = cat.id
  return map
}

async function createService(cleanerId: string, categoryId: string | null, service: {
  title: string
  description: string
  durationHours: number
  pricePerSession: number
  minAreaSqm?: number
  maxAreaSqm?: number
}) {
  // Check if service already exists for this cleaner with same title
  const check = await supabaseFetch(`/rest/v1/services?cleaner_id=eq.${cleanerId}&title=eq.${encodeURIComponent(service.title)}&select=id`)
  if (check.ok && Array.isArray(check.data) && check.data.length > 0) {
    console.log(`    ↩ 服務「${service.title}」已存在`)
    return check.data[0].id
  }

  const res = await supabaseFetch('/rest/v1/services', {
    method: 'POST',
    headers: { 'Prefer': 'return=representation' },
    body: JSON.stringify({
      cleaner_id: cleanerId,
      category_id: categoryId,
      title: service.title,
      description: service.description,
      duration_hours: service.durationHours,
      price_per_session: service.pricePerSession,
      min_area_sqm: service.minAreaSqm || null,
      max_area_sqm: service.maxAreaSqm || null,
      is_active: true,
    }),
  })
  if (!res.ok) {
    console.error(`    ✗ 建立服務失敗:`, res.data)
    return null
  }
  return Array.isArray(res.data) ? res.data[0].id : res.data.id
}

async function setAvailability(cleanerId: string, days: number[]) {
  // Delete existing rules
  await supabaseFetch(`/rest/v1/availability_rules?cleaner_id=eq.${cleanerId}`, {
    method: 'DELETE',
    headers: { 'Prefer': 'return=minimal' },
  })

  // Insert new rules
  const rules = days.map(day => ({
    cleaner_id: cleanerId,
    day_of_week: day,
    start_time: '09:00:00',
    end_time: '18:00:00',
    is_active: true,
  }))

  const res = await supabaseFetch('/rest/v1/availability_rules', {
    method: 'POST',
    headers: { 'Prefer': 'return=minimal' },
    body: JSON.stringify(rules),
  })
  return res.ok
}

// ─── Main ──────────────────────────────────────────────────────────────────

async function main() {
  console.log('🌱 開始建立清潔師種子資料...\n')

  const categories = await getCategories()
  console.log('📂 類別:', Object.keys(categories))
  console.log()

  const results: Array<{ name: string; email: string; cleanerId: string; servicesCount: number }> = []

  for (const cleaner of cleanersData) {
    console.log(`👤 處理清潔師：${cleaner.fullName} (${cleaner.email})`)

    // 1. Create or find auth user
    let userId: string | null = null
    const created = await createAuthUser(cleaner.email, cleaner.password, cleaner.fullName)
    if (created) {
      userId = created.id
      console.log(`  ✓ Auth user 建立完成 (id=${userId})`)
    } else {
      const existing = await findUserByEmail(cleaner.email)
      if (existing) {
        userId = existing.id
        console.log(`  ✓ Auth user 已存在 (id=${userId})`)
      }
    }
    if (!userId) { console.log('  ✗ 跳過\n'); continue }

    // 2. Upsert profile
    await upsertProfile(userId, cleaner.email, cleaner.fullName, cleaner.phone)
    console.log(`  ✓ Profile 已設定`)

    // 3. Create cleaner record
    const cleanerId = await upsertCleaner(userId, {
      displayName: cleaner.displayName,
      bio: cleaner.bio,
      city: cleaner.city,
      district: cleaner.district,
    })
    if (!cleanerId) { console.log('  ✗ 建立 cleaner 失敗，跳過\n'); continue }
    console.log(`  ✓ Cleaner 已建立 (id=${cleanerId})`)

    // 4. Create services
    let servicesCount = 0
    for (const svc of cleaner.services) {
      const catId = categories[svc.categorySlug] || null
      const svcId = await createService(cleanerId, catId, svc)
      if (svcId) {
        console.log(`    ✓ 服務：${svc.title} (NT$${svc.pricePerSession}/${svc.durationHours}hr)`)
        servicesCount++
      }
    }

    // 5. Set availability
    const avOk = await setAvailability(cleanerId, cleaner.availabilityDays)
    const dayNames: Record<number, string> = { 0: '日', 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六' }
    const dayStr = cleaner.availabilityDays.map(d => `週${dayNames[d]}`).join('、')
    console.log(`  ${avOk ? '✓' : '✗'} 可接單時段：${dayStr} 09:00-18:00`)

    results.push({ name: cleaner.fullName, email: cleaner.email, cleanerId, servicesCount })
    console.log()
  }

  console.log('─'.repeat(60))
  console.log('✅ 種子資料建立完成！\n')
  console.log('📋 清潔師帳號總覽（密碼統一：PureVista2026!）：')
  for (const r of results) {
    console.log(`  • ${r.name} (${r.email}) — ${r.servicesCount} 個方案 — ID: ${r.cleanerId}`)
  }
  console.log('\n🔗 前台查看：https://pure-vista.vercel.app/cleaners')
}

main().catch(console.error)
