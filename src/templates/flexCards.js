/**
 * ฟังก์ชันสร้าง Flex Message Cards สำหรับ LINE Bot
 */

/**
 * การ์ดแสดงผลสถิติการเข้าแถวของนักเรียนรายบุคคล
 */
export function createStudentCard(student) {
  const isGood = student.percentage >= 80;
  const isWarning = student.percentage >= 60 && student.percentage < 80;

  const themeColor = isGood ? '#10B981' : isWarning ? '#F59E0B' : '#EF4444';
  const statusText = isGood ? 'ผ่านเกณฑ์ปกติ' : isWarning ? 'เฝ้าระวัง (ใกล้ตกเกณฑ์)' : 'ไม่ผ่านเกณฑ์ (วิกฤต)';
  const statusBg = isGood ? '#ECFDF5' : isWarning ? '#FFFBEB' : '#FEF2F2';

  return {
    type: 'flex',
    altText: `สถิติเข้าแถว: ${student.name} (${student.percentage}%)`,
    contents: {
      type: 'bubble',
      size: 'mega',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: themeColor,
        paddingTop: '20px',
        paddingBottom: '20px',
        paddingStart: '20px',
        paddingEnd: '20px',
        contents: [
          {
            type: 'text',
            text: 'ระบบติดตามการเข้าแถว',
            color: '#FFFFFFCC',
            size: 'xs',
            weight: 'bold'
          },
          {
            type: 'text',
            text: student.name,
            color: '#FFFFFF',
            size: 'xl',
            weight: 'bold',
            wrap: true,
            margin: 'sm'
          },
          {
            type: 'text',
            text: `รหัส: ${student.studentId} | ห้อง ${student.classroom} (${student.gradeLevel})`,
            color: '#FFFFFFE6',
            size: 'xs',
            margin: 'xs'
          }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '20px',
        contents: [
          // กล่องสถานะ
          {
            type: 'box',
            layout: 'horizontal',
            backgroundColor: statusBg,
            cornerRadius: 'md',
            paddingAll: '10px',
            contents: [
              {
                type: 'text',
                text: `สถานะ: ${statusText}`,
                size: 'sm',
                weight: 'bold',
                color: themeColor,
                align: 'center'
              }
            ]
          },
          // เปอร์เซ็นต์เข้าแถว
          {
            type: 'box',
            layout: 'vertical',
            margin: 'lg',
            contents: [
              {
                type: 'box',
                layout: 'horizontal',
                contents: [
                  {
                    type: 'text',
                    text: 'ร้อยละการเข้าร่วม',
                    size: 'sm',
                    color: '#6B7280'
                  },
                  {
                    type: 'text',
                    text: `${student.percentage}%`,
                    size: 'xl',
                    weight: 'bold',
                    color: themeColor,
                    align: 'end'
                  }
                ]
              },
              // Progress Bar
              {
                type: 'box',
                layout: 'vertical',
                backgroundColor: '#E5E7EB',
                height: '8px',
                cornerRadius: '4px',
                margin: 'sm',
                contents: [
                  {
                    type: 'box',
                    layout: 'vertical',
                    backgroundColor: themeColor,
                    width: `${Math.min(100, Math.max(0, student.percentage))}%`,
                    height: '8px',
                    cornerRadius: '4px'
                  }
                ]
              }
            ]
          },
          {
            type: 'separator',
            margin: 'xl'
          },
          // สรุปครั้งที่มา/ขาด
          {
            type: 'box',
            layout: 'horizontal',
            margin: 'xl',
            contents: [
              {
                type: 'box',
                layout: 'vertical',
                alignItems: 'center',
                contents: [
                  {
                    type: 'text',
                    text: 'กิจกรรมทั้งหมด',
                    size: 'xxs',
                    color: '#9CA3AF'
                  },
                  {
                    type: 'text',
                    text: `${student.totalActivities} ครั้ง`,
                    size: 'md',
                    weight: 'bold',
                    color: '#1F2937'
                  }
                ]
              },
              {
                type: 'box',
                layout: 'vertical',
                alignItems: 'center',
                contents: [
                  {
                    type: 'text',
                    text: 'เข้าร่วมแล้ว',
                    size: 'xxs',
                    color: '#9CA3AF'
                  },
                  {
                    type: 'text',
                    text: `${student.attended} ครั้ง`,
                    size: 'md',
                    weight: 'bold',
                    color: '#10B981'
                  }
                ]
              },
              {
                type: 'box',
                layout: 'vertical',
                alignItems: 'center',
                contents: [
                  {
                    type: 'text',
                    text: 'ขาดแถว',
                    size: 'xxs',
                    color: '#9CA3AF'
                  },
                  {
                    type: 'text',
                    text: `${student.absent} ครั้ง`,
                    size: 'md',
                    weight: 'bold',
                    color: '#EF4444'
                  }
                ]
              }
            ]
          }
        ]
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        paddingStart: '20px',
        paddingEnd: '20px',
        paddingBottom: '16px',
        contents: [
          {
            type: 'text',
            text: '💡 เกณฑ์การผ่านกิจกรรม: ต้องมีสถิติเข้าแถวไม่น้อยกว่า 80%',
            size: 'xxs',
            color: '#9CA3AF',
            wrap: true,
            align: 'center'
          }
        ]
      }
    }
  };
}

/**
 * การ์ดสรุปภาพรวมโรงเรียน/วิทยาลัย
 */
export function createOverviewCard(overview) {
  return {
    type: 'flex',
    altText: `ภาพรวมการเข้าแถว (เฉลี่ย ${overview.avgPercentage}%)`,
    contents: {
      type: 'bubble',
      size: 'mega',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#3B82F6',
        paddingAll: '20px',
        contents: [
          {
            type: 'text',
            text: '📊 สรุปภาพรวมสถิติการเข้าแถว',
            color: '#FFFFFF',
            size: 'lg',
            weight: 'bold'
          },
          {
            type: 'text',
            text: `นักเรียน ปวช. ทั้งหมด ${overview.totalStudents} คน`,
            color: '#FFFFFFE6',
            size: 'xs',
            margin: 'xs'
          }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '20px',
        contents: [
          {
            type: 'box',
            layout: 'horizontal',
            contents: [
              {
                type: 'text',
                text: 'ร้อยละการเข้าร่วมเฉลี่ย',
                size: 'sm',
                color: '#6B7280'
              },
              {
                type: 'text',
                text: `${overview.avgPercentage}%`,
                size: 'xxl',
                weight: 'bold',
                color: '#3B82F6',
                align: 'end'
              }
            ]
          },
          {
            type: 'separator',
            margin: 'lg'
          },
          {
            type: 'box',
            layout: 'vertical',
            margin: 'lg',
            spacing: 'sm',
            contents: [
              {
                type: 'box',
                layout: 'horizontal',
                contents: [
                  { type: 'text', text: '🟢 ผ่านเกณฑ์ (>= 80%)', size: 'sm', color: '#10B981' },
                  { type: 'text', text: `${overview.goodCount} คน`, size: 'sm', weight: 'bold', align: 'end' }
                ]
              },
              {
                type: 'box',
                layout: 'horizontal',
                contents: [
                  { type: 'text', text: '🟡 เฝ้าระวัง (60-79%)', size: 'sm', color: '#F59E0B' },
                  { type: 'text', text: `${overview.warningCount} คน`, size: 'sm', weight: 'bold', align: 'end' }
                ]
              },
              {
                type: 'box',
                layout: 'horizontal',
                contents: [
                  { type: 'text', text: '🔴 ตกเกณฑ์ (< 60%)', size: 'sm', color: '#EF4444' },
                  { type: 'text', text: `${overview.dangerCount} คน`, size: 'sm', weight: 'bold', align: 'end' }
                ]
              }
            ]
          }
        ]
      }
    }
  };
}

/**
 * การ์ดช่วยเหลือ / เมนูการใช้งาน
 */
export function createHelpCard() {
  return {
    type: 'flex',
    altText: 'วิธีใช้งานบอตติดตามการเข้าแถว',
    contents: {
      type: 'bubble',
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '20px',
        contents: [
          {
            type: 'text',
            text: '🤖 บอตติดตามการเข้าแถว',
            weight: 'bold',
            size: 'lg',
            color: '#1E293B'
          },
          {
            type: 'text',
            text: 'ท่านสามารถพิมพ์คำสั่งต่อไปนี้เพื่อดูข้อมูล:',
            size: 'xs',
            color: '#64748B',
            margin: 'sm'
          },
          {
            type: 'separator',
            margin: 'md'
          },
          {
            type: 'box',
            layout: 'vertical',
            margin: 'md',
            spacing: 'sm',
            contents: [
              {
                type: 'text',
                text: '1. พิมพ์ รหัสนักเรียน (เช่น 69219100003)',
                size: 'sm',
                weight: 'bold',
                color: '#3B82F6'
              },
              {
                type: 'text',
                text: '   เพื่อดูสถิติการเข้าแถวรายบุคคล',
                size: 'xs',
                color: '#64748B'
              },
              {
                type: 'text',
                text: '2. พิมพ์ "สถิติ" หรือ "ภาพรวม"',
                size: 'sm',
                weight: 'bold',
                color: '#3B82F6',
                margin: 'sm'
              },
              {
                type: 'text',
                text: '   เพื่อดูภาพรวมเปอร์เซ็นต์ทั้งโรงเรียน',
                size: 'xs',
                color: '#64748B'
              },
              {
                type: 'text',
                text: '3. พิมพ์ "คนขาด" หรือ "ขาดแถว"',
                size: 'sm',
                weight: 'bold',
                color: '#3B82F6',
                margin: 'sm'
              },
              {
                type: 'text',
                text: '   เพื่อดูรายงานคนไม่มาเข้าแถววันนี้',
                size: 'xs',
                color: '#64748B'
              }
            ]
          }
        ]
      }
    }
  };
}
