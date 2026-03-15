// require('dotenv').config()
// const { createClient } = require('@supabase/supabase-js')

// const supabase = createClient(
//   process.env.SUPABASE_URL,
//   process.env.SUPABASE_ANON_KEY,
//   { auth: { persistSession: false } }
// )

// let sessionId = null
// let employeeId = null

// async function init(empId, sessId) {
//   employeeId = empId
//   sessionId = sessId
// }

// async function uploadScreenshot(buffer, sessionMins) {
//   if (!employeeId || !sessionId) return
//   try {
//     const ts = new Date().toISOString().replace(/[:.]/g, '-')
//     const path = `${employeeId}/${ts}.png`

//     const { error } = await supabase.storage
//       .from('screenshots')
//       .upload(path, buffer, { contentType: 'image/png' })

//     if (error) { console.error('Upload error:', error.message); return }

//     const { data: { publicUrl } } = supabase.storage
//       .from('screenshots')
//       .getPublicUrl(path)

//     await supabase.from('screenshots').insert({
//       session_id: sessionId,
//       employee_id: employeeId,
//       file_path: path,
//       file_url: publicUrl,
//       captured_at: new Date().toISOString(),
//       session_time_minutes: sessionMins,
//     })

//     console.log('Screenshot saved:', path)
//   } catch (e) {
//     console.error('Screenshot exception:', e.message)
//   }
// }

// async function saveActivity(keyboard, mouse, isIdle) {
//   if (!sessionId || !employeeId) return
//   try {
//     await supabase.from('activity_logs').insert({
//       session_id: sessionId,
//       employee_id: employeeId,
//       keyboard_count: keyboard,
//       mouse_count: mouse,
//       is_idle: isIdle,
//     })
//   } catch (e) {
//     console.error('Activity log error:', e.message)
//   }
// }

// async function updateStats(workMins, keyboard, mouse, productivity) {
//   if (!sessionId) return
//   try {
//     await supabase
//       .from('work_sessions')
//       .update({
//         total_work_minutes: workMins,
//         keyboard_activity: keyboard,
//         mouse_activity: mouse,
//         productivity_score: productivity,
//       })
//       .eq('id', sessionId)
//   } catch (e) {
//     console.error('Stats update error:', e.message)
//   }
// }

// async function checkOut(workMins, keyboard, mouse, productivity) {
//   if (!sessionId) return
//   try {
//     await supabase
//       .from('work_sessions')
//       .update({
//         check_out: new Date().toISOString(),
//         total_work_minutes: workMins,
//         keyboard_activity: keyboard,
//         mouse_activity: mouse,
//         productivity_score: productivity,
//       })
//       .eq('id', sessionId)
//     sessionId = null
//     employeeId = null
//   } catch (e) {
//     console.error('Checkout error:', e.message)
//   }
// }

// module.exports = { init, uploadScreenshot, saveActivity, updateStats, checkOut }
require('dotenv').config()
const { createClient } = require('@supabase/supabase-js')

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY,
  { auth: { persistSession: false } }
)

let sessionId = null
let employeeId = null

async function init(empId, sessId) {
  employeeId = empId
  sessionId = sessId
  console.log('Uploader init — employee:', empId, 'session:', sessId)
}

async function uploadScreenshot(buffer, sessionMins) {
  if (!employeeId || !sessionId) {
    console.error('uploadScreenshot: employeeId or sessionId missing')
    return null
  }

  try {
    const ts = Date.now()
    const filePath = `${employeeId}/${ts}.png`

    console.log('Uploading screenshot to:', filePath, 'size:', buffer.length)

    // Storage upload
    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from('screenshots')
      .upload(filePath, buffer, {
        contentType: 'image/png',
        upsert: true,
      })

    if (uploadError) {
      console.error('Storage upload error:', uploadError.message)
      return null
    }

    console.log('Storage upload success:', uploadData.path)

    // Public URL
    const { data: urlData } = supabase
      .storage
      .from('screenshots')
      .getPublicUrl(filePath)

    const publicUrl = urlData.publicUrl
    console.log('Public URL:', publicUrl)

    // DB insert
    const { error: dbError } = await supabase
      .from('screenshots')
      .insert({
        session_id: sessionId,
        employee_id: employeeId,
        file_path: filePath,
        file_url: publicUrl,
        captured_at: new Date().toISOString(),
        session_time_minutes: sessionMins,
      })

    if (dbError) {
      console.error('DB insert error:', dbError.message)
      return null
    }

    console.log('Screenshot saved to DB successfully')
    return publicUrl
  } catch (e) {
    console.error('uploadScreenshot exception:', e.message)
    return null
  }
}

async function saveActivity(keyboard, mouse, isIdle) {
  if (!sessionId || !employeeId) return
  try {
    const { error } = await supabase.from('activity_logs').insert({
      session_id: sessionId,
      employee_id: employeeId,
      keyboard_count: keyboard,
      mouse_count: mouse,
      is_idle: isIdle,
    })
    if (error) console.error('Activity log error:', error.message)
  } catch (e) {
    console.error('saveActivity exception:', e.message)
  }
}

async function updateStats(workMins, keyboard, mouse, productivity) {
  if (!sessionId) return
  try {
    const { error } = await supabase
      .from('work_sessions')
      .update({
        total_work_minutes: workMins,
        keyboard_activity: keyboard,
        mouse_activity: mouse,
        productivity_score: productivity,
      })
      .eq('id', sessionId)
    if (error) console.error('Stats update error:', error.message)
  } catch (e) {
    console.error('updateStats exception:', e.message)
  }
}

async function checkOut(workMins, keyboard, mouse, productivity) {
  if (!sessionId) return
  try {
    const { error } = await supabase
      .from('work_sessions')
      .update({
        check_out: new Date().toISOString(),
        total_work_minutes: workMins,
        keyboard_activity: keyboard,
        mouse_activity: mouse,
        productivity_score: productivity,
      })
      .eq('id', sessionId)
    if (error) console.error('Checkout error:', error.message)
    sessionId = null
    employeeId = null
    console.log('Checkout complete')
  } catch (e) {
    console.error('checkOut exception:', e.message)
  }
}

module.exports = {
  init,
  uploadScreenshot,
  saveActivity,
  updateStats,
  checkOut,
}