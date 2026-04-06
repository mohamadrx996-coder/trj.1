import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json()
    
    if (!token) {
      return NextResponse.json({ 
        valid: false, 
        error: 'التوكن مطلوب' 
      }, { status: 400 })
    }

    // تحديد نوع التوكن
    const isBot = token.startsWith('Bot ') || token.length === 59
    
    // إرسال طلب للتحقق
    const res = await fetch('https://discord.com/api/v10/users/@me', {
      method: 'GET',
      headers: {
        'Authorization': isBot && !token.startsWith('Bot ') ? `Bot ${token}` : token,
        'Content-Type': 'application/json'
      }
    })

    if (res.status === 401) {
      return NextResponse.json({ 
        valid: false, 
        error: '❌ التوكن غير صالح - Unauthorized'
      })
    }

    if (res.status === 403) {
      return NextResponse.json({ 
        valid: false, 
        error: '❌ التوكن محظور - Forbidden'
      })
    }

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}))
      return NextResponse.json({ 
        valid: false, 
        error: `❌ خطأ: ${errorData.message || res.status}`
      })
    }

    const userData = await res.json()
    
    // جلب السيرفرات إذا كان توكن مستخدم
    let guilds: any[] = []
    if (!isBot) {
      const guildsRes = await fetch('https://discord.com/api/v10/users/@me/guilds', {
        method: 'GET',
        headers: {
          'Authorization': token,
          'Content-Type': 'application/json'
        }
      })
      
      if (guildsRes.ok) {
        guilds = await guildsRes.json()
      }
    }

    return NextResponse.json({ 
      valid: true,
      user: {
        id: userData.id,
        username: userData.username,
        discriminator: userData.discriminator,
        avatar: userData.avatar,
        email: userData.email,
        phone: userData.phone,
        verified: userData.verified,
        mfa_enabled: userData.mfa_enabled,
        locale: userData.locale,
        flags: userData.flags,
        premium_type: userData.premium_type
      },
      type: isBot ? 'bot' : 'user',
      guilds: guilds.map((g: any) => ({
        id: g.id,
        name: g.name,
        owner: g.owner,
        permissions: g.permissions,
        icon: g.icon
      }))
    })

  } catch (error: any) {
    return NextResponse.json({ 
      valid: false, 
      error: 'خطأ: ' + (error.message || 'Unknown error')
    }, { status: 500 })
  }
}
