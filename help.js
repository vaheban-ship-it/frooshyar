// فایل راهنمای جامع و دستیار هوشمند ماژولار فروش‌یار
// طراح و معمار نرم‌افزار: علی نصیری صومعه علیا

document.addEventListener("DOMContentLoaded", function() {
    loadHelpContent();
    renderAiAssistantContent();
});

function _loadHelpContentBase() {
    const container = document.getElementById('help-cards-container');
    if (!container) return;

    const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
    const fmtNum = (typeof window.fmt === 'function')
        ? window.fmt
        : function(n) { return Number(n || 0).toLocaleString(isEn ? 'en-US' : 'fa-IR'); };

    container.style.maxHeight = "58vh";
    container.style.overflowY = "auto";
    container.style.paddingRight = "6px";
    container.style.paddingLeft = "6px";

    if (isEn) {
        container.innerHTML = `
          <div style="font-size: 0.81rem; color: var(--primary); margin-bottom: 12px; text-align: center; background: #fdf2f8; padding: 10px; border-radius: 10px; border: 1.5px dashed var(--primary); font-weight: bold;">
            🌟 To get the most out of "Frooshyar", follow these steps in order:
          </div>

          <div style="background: #ffffff; border: 1.5px solid #bbf7d0; border-right: 5px solid var(--success); border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: var(--success); font-weight: bold; font-size: 0.9rem;">
              <i class="fas fa-check-circle" style="font-size: 1.1rem;"></i> Store Identity & Backup
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.6; margin: 0;">
              Enter your store name and subtitle under <b>"More / Settings"</b> so they appear on all invoices. You can also switch the app language right there.<br>
              💡 <b>Tip:</b> Save a <b>Backup</b> file to your device periodically to keep your store data safe.
            </p>
          </div>

          <div style="background: #ffffff; border: 1.5px solid #fbcfe8; border-right: 5px solid var(--primary); border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: var(--primary); font-weight: bold; font-size: 0.9rem;">
              <i class="fas fa-credit-card" style="font-size: 1.1rem;"></i> Cards, Wallets & Contact Info
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.6; margin: 0;">
              In <b>"More / Settings"</b>, add your bank cards, IBANs, and check the ones you want printed on invoices. Configure payment methods (Cash, Check, POS), addresses, phone numbers, and Crypto wallet addresses here too.
            </p>
          </div>

          <div style="background: #ffffff; border: 1.5px solid #fde68a; border-right: 5px solid var(--warning); border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #d97706; font-weight: bold; font-size: 0.9rem;">
              <i class="fas fa-users" style="font-size: 1.1rem;"></i> Register Customers & Suppliers (Important!)
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.6; margin: 0;">
              ⚠️ <b>Common Mistake:</b> Before issuing a sale or purchase invoice, make sure your customers or suppliers are registered in the <b>"Customers"</b> or <b>"Suppliers"</b> tabs.
            </p>
          </div>

          <div style="background: #ffffff; border: 1.5px solid #bae6fd; border-right: 5px solid #0284c7; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #0284c7; font-weight: bold; font-size: 0.9rem;">
              <i class="fas fa-boxes" style="font-size: 1.1rem;"></i> Products & Inventory
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.6; margin: 0;">
              Add your items with buy and sell prices in the <b>"Products"</b> tab. The app generates a 15-digit system code automatically, and you can also scan factory barcodes with your camera.
            </p>
          </div>

          <div style="background: #ffffff; border: 1.5px solid #fecaca; border-right: 5px solid var(--danger); border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: var(--danger); font-weight: bold; font-size: 0.9rem;">
              <i class="fas fa-receipt" style="font-size: 1.1rem;"></i> Sales & Purchase Invoices
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.6; margin: 0;">
              In <b>"Sales"</b> or <b>"Purchases"</b>, create invoices, add line items, apply discounts, and select payment details so inventory and party balances update automatically.
            </p>
          </div>

          <div style="background: #ffffff; border: 1.5px solid #e5e7eb; border-right: 5px solid #6b7280; border-radius: 12px; padding: 12px; margin-bottom: 14px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #4b5563; font-weight: bold; font-size: 0.9rem;">
              <i class="fas fa-wallet" style="font-size: 1.1rem;"></i> Expenses & Financial Reports
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.6; margin: 0;">
              Record rent or daily expenses quickly via <b>Voice Input</b> or <b>Paste SMS</b>. Use Reports and the Calendar to track balances and net profit.
            </p>
          </div>

          <div style="background: #ffffff; border: 1.5px solid #bae6fd; border-right: 5px solid #0369a1; border-radius: 12px; padding: 12px; margin-bottom: 14px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #0369a1; font-weight: bold; font-size: 0.9rem;">
              <i class="fas fa-sms" style="font-size: 1.1rem;"></i> Smart SMS Paste (Bills, Bank SMS, Top-up & more)
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
              1. <b>Copy</b> the SMS in your messages app (long-press the SMS → Copy).<br>
              2. In Expenses, tap <b>"Paste SMS"</b>. Nothing else opens and the clipboard is never read automatically.<br>
              3. <b>Paste</b> the text into the box (long-press the box → Paste). The title, category and amount (in <b>Toman</b>) are detected instantly and shown as a preview.<br>
              4. Tap <b>Apply to form</b>, check the values and save. If several amounts are found, tap the right one under "Other amounts".<br>
              5. <b>Supported:</b> utility bills (water, electricity, gas, landline, mobile), top-up &amp; internet, bank SMS (purchase, withdrawal, card-to-card, transfer, bill payment), tolls, fines and installments. Balances, dates, card numbers and IDs are never taken as the amount.<br>
              6. <b>Note:</b> Deposit SMS are not expenses and are ignored. Use one SMS at a time. SMS amounts are in Rials and are converted to Toman automatically.
            </p>
          </div>

          <div style="font-size: 0.82rem; color: #1e293b; margin: 16px 0 10px 0; text-align: center; background: #f1f5f9; padding: 8px; border-radius: 8px; font-weight: bold; border: 1px solid #cbd5e1;">
            📚 Detailed Reference Notes
          </div>

          <div style="background: #ffffff; border: 1.5px solid #99f6e4; border-right: 5px solid #0d9488; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #0d9488; font-weight: bold; font-size: 0.88rem;">
              <i class="fas fa-balance-scale" style="font-size: 1.05rem;"></i> Product Units in Settings & Invoices
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
              Product units (such as <i>pcs, kg, meter, pack</i>) let you sell or buy items in the measurement unit that fits your business:<br>
              • <b>Managing in Settings:</b> Add custom units, enable/disable active units, or remove unused ones so only relevant units appear in forms.<br>
              • <b>Effect on Price & Invoices:</b> Selecting a unit updates the unit price label and prints the item's unit clearly on invoice previews and shared text.<br>
              • <b>Tip:</b> Keep unit names consistent across products and invoices for clear stock and sales tracking.
            </p>
          </div>

          <div style="background: #ffffff; border: 1.5px solid #fce7f3; border-right: 5px solid #db2777; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #db2777; font-weight: bold; font-size: 0.88rem;">
              <i class="fas fa-tags" style="font-size: 1.05rem;"></i> Managing Product Categories (Add & Delete)
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
              You can create custom categories on the fly while adding products or purchase invoices so they appear as quick-tap category chips:<br>
              • <b>Add a category:</b> Type a new category name in the category field when adding an item; it is saved automatically and shown as a selectable chip.<br>
              • <b>Quick selection:</b> Tap any category chip in the horizontal bar instead of retyping it.<br>
              • <b>Delete a category:</b> Tap the remove/close icon on a category chip to clean up unused categories and keep your list organized.
            </p>
          </div>

          <div style="background: #ffffff; border: 1.5px solid #f5d0fe; border-right: 5px solid #a21caf; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #a21caf; font-weight: bold; font-size: 0.88rem;">
              <i class="fas fa-sliders-h" style="font-size: 1.05rem;"></i> Dynamic Payment Types Manager
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
              Under <b>"Manage Payment Types"</b>, you can customize settlement methods and define custom detail fields for each:<br>
              • <b>1. Methods:</b> Default types (Cash, Check, POS, Card-to-Card) are ready, and you can add new ones or remove unused ones.<br>
              • <b>2. Custom Detail Fields:</b> Use <b>"+ Add Detail Field"</b> under a method to specify extra fields during checkout (e.g., Check number & due date for Checks, or tracking code for Card transfers).<br>
              • <b>3. Two Columns:</b> Enter the <i>Field Label</i> on the right/first box and a <i>Hint/Example</i> on the left/second box; use <b>(×)</b> to remove a field.
            </p>
          </div>

          <div style="background: #ffffff; border: 1.5px solid #c7d2fe; border-right: 5px solid #4f46e5; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #4f46e5; font-weight: bold; font-size: 0.88rem;">
              <i class="fas fa-clock" style="font-size: 1.05rem;"></i> 15-Digit System Product Code
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
              Each 15-digit code encodes structured registration metadata:<br>
              • <b>First 6 digits:</b> Registration <b>date</b>.<br>
              • <b>Next 6 digits:</b> Registration <b>time</b> (hour, minute, second).<br>
              • <b>Last 3 digits:</b> Item <b>sequence/count</b> within that batch/invoice.<br>
              • <b>Benefit:</b> Gives every item—even handmade or barcode-free goods—a unique, traceable code.
            </p>
          </div>

          <div style="background: #ffffff; border: 1.5px solid #ddd6fe; border-right: 5px solid #7c3aed; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #7c3aed; font-weight: bold; font-size: 0.88rem;">
              <i class="fas fa-barcode" style="font-size: 1.05rem;"></i> Factory Barcode vs. System Code
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
              Standard retail barcodes identify manufacturer/product codes and include a check digit. Scanning factory barcodes with your camera speeds up lookup, while the 15-digit system code handles items without factory barcodes.
            </p>
          </div>

          <div style="background: #ffffff; border: 1.5px solid #a7f3d0; border-right: 5px solid #059669; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #059669; font-weight: bold; font-size: 0.88rem;">
              <i class="fas fa-exchange-alt" style="font-size: 1.05rem;"></i> Excess Received & Excess Paid
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
              • <b>Excess Received:</b> When a customer pays more than the invoice receivable amount, the extra amount is tracked as excess received so it is never lost.<br>
              • <b>Excess Paid:</b> When you pay a supplier more than the invoice payable amount, the extra amount is tracked as excess paid for future settlements.
            </p>
          </div>

          <div style="background: #ffffff; border: 1.5px solid #fed7aa; border-right: 5px solid #ea580c; border-radius: 12px; padding: 12px; margin-bottom: 4px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #ea580c; font-weight: bold; font-size: 0.88rem;">
              <i class="fas fa-book-open" style="font-size: 1.05rem;"></i> Why Ledger Entries Matter
            </div>
            <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
              Recording partial payments, settlements, and excess amounts in the <b>Ledger</b> keeps every customer and supplier balance accurate and transparent at all times.
            </p>
          </div>
        `;
        return;
    }

    container.innerHTML = `
      <div style="font-size: 0.81rem; color: var(--primary); margin-bottom: 12px; text-align: center; background: #fdf2f8; padding: 10px; border-radius: 10px; border: 1.5px dashed var(--primary); font-weight: bold;">
        🌟 کاسب عزیز، برای اینکه «فروش‌یار» مثل ساعت برایت کار کند، این مراحل را به ترتیب طی کن:
      </div>

      <div style="background: #ffffff; border: 1.5px solid #bbf7d0; border-right: 5px solid var(--success); border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: var(--success); font-weight: bold; font-size: 0.9rem;">
          <i class="fas fa-check-circle" style="font-size: 1.1rem;"></i> هویت مغازه و پشتیبان‌گیری
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.6; margin: 0;">
          اسم مغازه و شعارت رو در بخش <b>«بیشتر / تنظیمات»</b> وارد کن تا پایین تمام فاکتورها چاپ بشه. زبان برنامه رو هم همینجا انتخاب کن.<br>
          💡 <b>یادت نره:</b> هر چند وقت یک‌بار از همین بخش تنظیمات، یک <b>فایل پشتیبان (Backup)</b> توی گوشیت ذخیره کن تا خیالت از امنیت اطلاعاتت راحت باشه.
        </p>
      </div>

      <div style="background: #ffffff; border: 1.5px solid #fbcfe8; border-right: 5px solid var(--primary); border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: var(--primary); font-weight: bold; font-size: 0.9rem;">
          <i class="fas fa-credit-card" style="font-size: 1.1rem;"></i> ست کردن کارت‌ها و درگاه‌ها
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.6; margin: 0;">
          باز هم در بخش <b>«بیشتر / تنظیمات»</b>، شماره کارت، شبا و حساب‌های بانکی‌تو وارد کن و تیک‌شون رو بزن تا خودکار زیر فاکتور مشتری بنشیند. روش‌های تسویه (نقدی، چک، کارت‌خوان)، آدرس‌ها، شماره‌های تماس و آدرس کیف‌پول رمزارز (Crypto) رو هم همینجا ردیف کن.
        </p>
      </div>

      <div style="background: #ffffff; border: 1.5px solid #fde68a; border-right: 5px solid var(--warning); border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #d97706; font-weight: bold; font-size: 0.9rem;">
          <i class="fas fa-users" style="font-size: 1.1rem;"></i> ثبت مشتریان و تأمین‌کنندگان (بسیار مهم!)
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.6; margin: 0;">
          ⚠️ <b>اشتباه رایج:</b> حواست باشه! قبل از اینکه بخوای فاکتور فروش یا خرید بزنی، اول باید اسم و مشخصات مشتری یا تأمین‌کننده‌ات رو توی تب‌های <b>«مشتریان»</b> یا <b>«تأمین»</b> ثبت کرده باشی تا موقع فاکتور زدن معطل نشی.
        </p>
      </div>

      <div style="background: #ffffff; border: 1.5px solid #bae6fd; border-right: 5px solid #0284c7; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #0284c7; font-weight: bold; font-size: 0.9rem;">
          <i class="fas fa-boxes" style="font-size: 1.1rem;"></i> بارگذاری کالاها و انبارداری
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.6; margin: 0;">
          در تب <b>«کالاها»</b>، جنس‌هات رو با قیمت خرید و فروش وارد کن. برنامه خودش یک کد ۱۵ رقمی سیستمی میده، ولی اگر بارکد کارخانه‌ای هم روی جعبه هست، می‌تونی با دوربین گوشی اسکن کنی و راحت توی انبار داشته باشیش.
        </p>
      </div>

      <div style="background: #ffffff; border: 1.5px solid #fecaca; border-right: 5px solid var(--danger); border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: var(--danger); font-weight: bold; font-size: 0.9rem;">
          <i class="fas fa-receipt" style="font-size: 1.1rem;"></i> صدور فاکتورهای فروش و خرید
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.6; margin: 0;">
          حالا در تب‌های <b>«فروش»</b> یا <b>«خرید»</b>، فاکتور رسمی صادر کن، اقلام رو اضافه کن، تخفیف بده و نحوه تسویه یا پرداخت رو مشخص کن تا انبار و حساب طرف مقابل خودکار به‌روز بشه.
        </p>
      </div>

      <div style="background: #ffffff; border: 1.5px solid #e5e7eb; border-right: 5px solid #6b7280; border-radius: 12px; padding: 12px; margin-bottom: 14px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #4b5563; font-weight: bold; font-size: 0.9rem;">
          <i class="fas fa-wallet" style="font-size: 1.1rem;"></i> ثبت هزینه‌ها و گزارشات مالی
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.6; margin: 0;">
          کرایه مغازه یا هزینه‌های روزمره رو می‌تونی با <b>ورودی صوتی یا الصاق پیامک</b> خیلی سریع ثبت کنی. از بخش گزارشات و تقویم هم می‌تونی مانده حساب‌ها و سود و زیان مغازه رو به راحتی زیر نظر داشته باشی.
        </p>
      </div>

      <div style="background: #ffffff; border: 1.5px solid #bae6fd; border-right: 5px solid #0369a1; border-radius: 12px; padding: 12px; margin-bottom: 14px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #0369a1; font-weight: bold; font-size: 0.9rem;">
          <i class="fas fa-sms" style="font-size: 1.1rem;"></i> راهنمای الصاق پیامک (قبوض، پیامک بانکی، شارژ و ...)
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
          ۱) پیامک را در برنامه پیامک‌ها <b>کپی</b> کنید (نگه‌داشتن انگشت روی پیامک ← Copy).<br>
          ۲) در بخش ثبت هزینه، دکمه <b>«الصاق پیامک»</b> را بزنید. هیچ برنامه‌ی دیگری باز نمی‌شود و کلیپ‌بورد هم خودکار خوانده نمی‌شود.<br>
          ۳) متن را در کادر بازشده <b>بچسبانید</b> (نگه‌داشتن انگشت روی کادر ← Paste). عنوان، دسته‌بندی و مبلغ (به <b>تومان</b>) همان لحظه تشخیص داده و به‌صورت پیش‌نمایش نشان داده می‌شود.<br>
          ۴) «<b>اعمال در فرم</b>» را بزنید، مقادیر را بررسی کنید و ثبت کنید. اگر چند مبلغ در پیامک بود، مبلغ درست را از بخش «مبلغ‌های دیگر» لمس کنید.<br>
          ۵) <b>پشتیبانی:</b> قبوض (آب، برق، گاز، تلفن ثابت، موبایل)، شارژ و اینترنت، پیامک بانکی (خرید، برداشت، کارت‌به‌کارت، انتقال، پرداخت قبض)، عوارض، جریمه و قسط. «مانده»، تاریخ، شماره کارت و شناسه‌ها هرگز به‌عنوان مبلغ انتخاب نمی‌شوند.<br>
          ۶) <b>توجه:</b> پیامک «واریز» هزینه نیست و نادیده گرفته می‌شود. هر بار یک پیامک بچسبانید. مبلغ پیامک‌ها به ریال است و خودکار به تومان تبدیل می‌شود.
        </p>
      </div>

      <div style="font-size: 0.82rem; color: #1e293b; margin: 16px 0 10px 0; text-align: center; background: #f1f5f9; padding: 8px; border-radius: 8px; font-weight: bold; border: 1px solid #cbd5e1;">
        📚 نکات تشریحی و دقیق برای درک کامل بخش‌ها
      </div>

      <div style="background: #ffffff; border: 1.5px solid #99f6e4; border-right: 5px solid #0d9488; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #0d9488; font-weight: bold; font-size: 0.88rem;">
          <i class="fas fa-balance-scale" style="font-size: 1.05rem;"></i> راهنمای مدیریت واحد کالا در تنظیمات و فاکتورها
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
          قابلیت <b>«واحد کالا»</b> به شما اجازه می‌دهد کالاها را بر اساس واحد شمارش یا وزن واقعی مغازه (مثل <i>عدد، کیلوگرم، متر، بسته یا جین</i>) مدیریت کنید:<br>
          • <b>مدیریت در تنظیمات:</b> در بخش تنظیمات می‌توانید واحدهای دلخواهتان را اضافه کنید، واحدهای فعال را تیک بزنید تا در فرم‌ها ظاهر شوند یا واحدهای غیرضروری را حذف کنید.<br>
          • <b>تغییر خودکار برچسب قیمت و چاپ فاکتور:</b> با انتخاب هر واحد، عنوان قیمت واحد متناسب با همان واحد تنظیم می‌شود و نام واحد هم در لیست اقلام و پیش‌نمایش فاکتور نمایش داده می‌شود.<br>
          • <b>نکته کاربردی:</b> برای اینکه موجودی انبار و قیمت‌گذاری دقیق بماند، واحد هر کالا را در خرید و فروش هماهنگ انتخاب کنید.
        </p>
      </div>

      <div style="background: #ffffff; border: 1.5px solid #fce7f3; border-right: 5px solid #db2777; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #db2777; font-weight: bold; font-size: 0.88rem;">
          <i class="fas fa-tags" style="font-size: 1.05rem;"></i> مدیریت دسته‌بندی کالاها (ایجاد و حذف دسته)
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
          یکی از امکانات کاربردی «فروش‌یار»، انعطاف در دسته‌بندی کالاهاست تا لیست دسته‌ها کاملاً متناسب با نوع مغازه خودت باشد:<br>
          • <b>ایجاد دسته‌بندی جدید:</b> هنگام ثبت کالا یا فاکتور خرید، نام دسته‌بندی دلخواه را در کادر دسته‌بندی بنویس تا به‌صورت خودکار ذخیره شود و در نوار دسته‌ها به شکل دکمه (Chip) ظاهر گردد.<br>
          • <b>انتخاب سریع با یک لمس:</b> در دفعات بعدی به جای تایپ مجدد، کافی است روی دکمه دسته‌بندی موردنظر بزنی.<br>
          • <b>حذف دسته‌بندی:</b> برای حذف دسته‌بندی‌های اضافی یا نامرتبط، روی علامت حذف/ضربدر روی همان دسته بزن تا فهرست دسته‌ها همیشه مرتب و کاربردی بماند.
        </p>
      </div>

      <div style="background: #ffffff; border: 1.5px solid #f5d0fe; border-right: 5px solid #a21caf; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #a21caf; font-weight: bold; font-size: 0.88rem;">
          <i class="fas fa-sliders-h" style="font-size: 1.05rem;"></i> آموزش سامانه پویای مدیریت انواع دریافت و پرداخت
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
          در بخش <b>«مدیریت انواع دریافت و پرداخت»</b> می‌توانی روش‌های تسویه مغازه را دقیقاً مطابق نیاز خودت بسازی و برای هرکدام فرم اطلاعات اختصاصی تعریف کنی:<br>
          • <b>۱. تعریف و مدیریت روش‌ها:</b> روش‌های پیش‌فرض (مثل نقد، چک، کارت‌خوان و کارت‌به‌کارت) از قبل آماده هستند و با دکمه <b>«+ افزودن نوع دریافت/پرداخت جدید»</b> می‌توانی روش‌های دلخواهت (مثل رمزارز، حواله پایا یا بن تخفیف) را اضافه یا روش‌های غیرضروری را حذف کنی.<br>
          • <b>۲. کادرهای جزئیات اختصاصی چیست؟</b> هر روش تسویه هنگام ثبت فاکتور یا سند، به اطلاعات خاصی نیاز دارد. با زدن دکمه <b>«+ افزودن کادر جزئیات»</b> زیر هر روش، تعیین می‌کنی موقع ثبت تراکنش چه فیلدهایی از کاربر پرسیده شود:<br>
          &nbsp;&nbsp;- <b>نقد:</b> نیازی به جزئیات اضافه ندارد و فقط مبلغ ثبت می‌شود.<br>
          &nbsp;&nbsp;- <b>چک:</b> کادرهایی مثل <i>شماره چک، نام صادرکننده، تاریخ سررسید و نام بانک/شعبه</i> تعریف می‌شود.<br>
          &nbsp;&nbsp;- <b>کارت‌خوان (پوز) و کارت‌به‌کارت:</b> کادرهایی مثل <i>شماره تراکنش/کد رهگیری و نام دستگاه یا بانک</i> قرار می‌گیرد.<br>
          • <b>۳. راهنمای پر کردن دو ستون در تنظیمات کادر:</b> برای هر کادر جدید که می‌سازی، دو جای خالی می‌بینی: در <b>کادر سمت راست</b> «عنوان فیلد» را بنویس (مثلاً: <i>کد رهگیری</i>) و در <b>کادر سمت چپ</b> یک «متن راهنما یا مثال» بنویس (مثلاً: <i>مثلاً: ۱۲۳۹۸۷</i>) تا موقع فاکتور زدن یادت بماند چه عددی وارد کنی. با دکمه قرمز <b>(×)</b> هم هر کادری را که نخواستی پاک می‌کنی.
        </p>
      </div>

      <div style="background: #ffffff; border: 1.5px solid #c7d2fe; border-right: 5px solid #4f46e5; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #4f46e5; font-weight: bold; font-size: 0.88rem;">
          <i class="fas fa-clock" style="font-size: 1.05rem;"></i> ساختار دقیق کد کالا (۱۵ رقمی) و کاربرد عملی آن
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
          این کد از ۱۵ رقم تشکیل شده و هر بخشش معنی مشخصی دارد:<br>
          • <b>۶ رقم اول:</b> نشان‌دهنده <b>تاریخ</b> ثبت است.<br>
          • <b>۶ رقم بعدی:</b> نشان‌دهنده <b>زمان</b> (ساعت، دقیقه و ثانیه) ثبت است.<br>
          • <b>۳ رقم آخر:</b> گویای <b>تعداد اقلام ثبت‌شده</b> در همان زمان/فاکتور است (تا اگر چند قلم در یک لحظه یا یک فاکتور ثبت شوند، هرکدام ترتیب و شمارنده خودش را داشته باشد).<br>
          • <b>فایده‌اش چیست؟</b> با یک نگاه به عدد می‌توانی بفهمی این کالا دقیقاً چه روزی و در چه ساعتی وارد سیستم شده و چندمین قلمِ ثبت‌شده در آن لحظه بوده است؛ مثلاً وقتی یک جنس را در دو تاریخ با دو قیمت خریدی، قاطی نمی‌کنی و برای اجناس دست‌ساز یا بدون بارکد هم یک کد یکتا و منظم داری.
        </p>
      </div>

      <div style="background: #ffffff; border: 1.5px solid #ddd6fe; border-right: 5px solid #7c3aed; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #7c3aed; font-weight: bold; font-size: 0.88rem;">
          <i class="fas fa-barcode" style="font-size: 1.05rem;"></i> ساختار بارکد و تفاوتش با کد سیستمی
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
          بارکد روی جعبه یا لیبل کالا از خطوط عمودی با ضخامت‌های متفاوت و یک رشته‌عدد تشکیل شده است. در بارکدهای استاندارد کالا (مثل بارکدهای ۱۳ رقمی)، بخش اول معمولاً به <b>کد کشور/تولیدکننده</b>، بخش وسط به <b>کد محصول</b> و رقم آخر به <b>رقم کنترلی (Check Digit)</b> اختصاص دارد تا اسکنر خطای خواندن را تشخیص دهد.<br>
          • <b>کاربردش در کار روزمره:</b> وقتی کالا بارکد کارخانه‌ای دارد، با اسکنر گوشی بدون تایپ دستی و بدون اشتباه بین مدل‌های مشابه، همان کالا را صدا می‌زنی یا ثبت می‌کنی. اگر هم کالا بارکد نداشته باشد، همان کد ۱۵ رقمیِ خودِ برنامه کارش را راه می‌اندازد.
        </p>
      </div>

      <div style="background: #ffffff; border: 1.5px solid #a7f3d0; border-right: 5px solid #059669; border-radius: 12px; padding: 12px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #059669; font-weight: bold; font-size: 0.88rem;">
          <i class="fas fa-exchange-alt" style="font-size: 1.05rem;"></i> مازاد دریافت و مازاد پرداخت یعنی چه و چطور کار می‌کند؟
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
          • <b>مازاد دریافت:</b> فرض کن فاکتور مشتری ۸۰۰ هزار تومان است ولی مشتری ۱ میلیون تومان واریز می‌کند یا بابت حساب قبلی/گرد کردن وجه مبلغ بیشتری می‌دهد؛ این ۲۰۰ هزار تومان اضافه در <b>مازاد دریافت</b> ثبت می‌شود تا پول اضافی گم نشود.<br>
          • <b>مازاد پرداخت:</b> زمانی است که شما به تأمین‌کننده مبلغی بیشتر از بدهی یا مانده فاکتور پرداخت می‌کنید؛ این مبلغ اضافه در <b>مازاد پرداخت</b> می‌آید تا در خریدهای بعدی یا تسویه حساب‌ها دقیقاً مشخص باشد چقدر اضافه پرداخت کرده‌اید.
        </p>
      </div>

      <div style="background: #ffffff; border: 1.5px solid #fed7aa; border-right: 5px solid #ea580c; border-radius: 12px; padding: 12px; margin-bottom: 4px; box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; color: #ea580c; font-weight: bold; font-size: 0.88rem;">
          <i class="fas fa-book-open" style="font-size: 1.05rem;"></i> چرا ثبت تراکنش‌ها در دفتر حساب ضروری است؟
        </div>
        <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.65; margin: 0;">
          بسیاری از خرید و فروش‌ها یا تسویه‌ها یک‌جا و نقدی تمام نمی‌شوند؛ مشتری بخشی را می‌دهد و بقیه می‌ماند، یا شما قسطی/مرحله‌ای به تأمین‌کننده پول می‌دهید. اگر هر دریافت، پرداخت یا مازاد را در <b>دفتر حساب</b> ثبت کنی:<br>
          • مانده واقعی هر مشتری و تأمین‌کننده همیشه جلوی چشمت است و جای بحث و فراموشی نمی‌ماند.<br>
          • در زمان تسویه حساب یا ارائه گزارش، همه‌چیز با سند و عدد دقیق در می‌آید و جلوی خطا و اختلاف حساب گرفته می‌شود.
        </p>
      </div>
    `;
}

// ==========================================
// کارت‌های تکمیلی راهنما + جستجو در راهنما
// ==========================================
function _helpExtraCard(color, border, icon, title, bodyHtml) {
  return '<div class="help-extra-card" style="background:#ffffff; border:1.5px solid ' + border + '; border-right:5px solid ' + color + '; border-radius:12px; padding:12px; margin-bottom:12px; box-shadow:0 2px 6px rgba(0,0,0,0.03);">' +
    '<div style="display:flex; align-items:center; gap:8px; margin-bottom:6px; color:' + color + '; font-weight:bold; font-size:0.88rem;">' +
    '<i class="fas ' + icon + '" style="font-size:1.05rem;"></i> ' + title + '</div>' +
    '<p style="font-size:0.8rem; color:#4b5563; line-height:1.7; margin:0;">' + bodyHtml + '</p></div>';
}

function _helpNormalize(str) {
  var s = String(str || '').replace(/[۰-۹]/g, function(d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); });
  s = s.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ').replace(/\s+/g, ' ').trim();
  return s.toLowerCase();
}

function _helpFilter(query) {
  var container = document.getElementById('help-cards-container');
  if (!container) return;
  var q = _helpNormalize(query);
  Array.prototype.forEach.call(container.children, function(ch) {
    if (ch.id === 'help-search-wrap') return;
    ch.style.display = (!q || _helpNormalize(ch.textContent).indexOf(q) !== -1) ? '' : 'none';
  });
}

function _appendHelpExtras() {
  var container = document.getElementById('help-cards-container');
  if (!container) return;
  var isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');

  var heading = '<div style="font-size:0.82rem; color:#1e293b; margin:16px 0 10px 0; text-align:center; background:#f1f5f9; padding:8px; border-radius:8px; font-weight:bold; border:1px solid #cbd5e1;">' +
    (isEn ? '🆕 Important Rules & Tips' : '🆕 نکات مهم و قوانین برنامه') + '</div>';

  var cards = isEn ? [
    _helpExtraCard('#c62828', '#fecaca', 'fa-bell', 'Alerts and Notifications',
      '• Open <b>Alerts</b> in the top bar. It lists low stock, large customer debts, large supplier balances and checks near their due date.<br>• For check alerts, write the due date like <b>1405/11/15</b>. After cashing or paying a check, tap <b>Done</b>.<br>• Change the limits under <b>Alert settings</b>.<br>• Android notifications work only in the app, with permission allowed. On some phones (e.g. Xiaomi) also turn on Autostart.'),
    _helpExtraCard('#7c3aed', '#ddd6fe', 'fa-palette', 'Themes',
      '• Tap <b>Theme</b> in the top bar and pick one of five themes. Your choice is saved.<br>• <b>Night</b> is dark. Invoices stay light so they print clearly.'),
    _helpExtraCard('#c2410c', '#fed7aa', 'fa-layer-group', 'Combined Payments (several methods in one invoice)',
      'In sale and purchase invoices you can <b>select several payment methods at once</b>; tap a method to add it, tap it again to remove it.<br>' +
      '• Each selected method gets its own <b>Amount</b> box and its own detail boxes (tracking code, cheque number, ...).<br>' +
      '• The <b>Received / Paid</b> box becomes the sum of the amounts automatically. If the sum is more than the invoice total, saving is blocked.<br>' +
      '• Whatever is left is recorded as <b>Credit</b> (the customer or supplier must be selected).<br>' +
      '• For a second cheque tap <b>+ Another check</b>.<br>' +
      '• The same works in <b>Customer / Supplier ledgers</b> when you record a settlement (Credit is not offered there). Record an <b>excess</b> amount separately, with one method.<br>' +
      '• The default order is POS, Card Transfer, Check, Cash, Credit. You can change names and detail boxes under <b>Manage Payment Types</b> in Settings.<br>' +
      '• On the printed invoice, the text message and the image, each method is shown on its own line with its amount.'),
    _helpExtraCard('#0f766e', '#99f6e4', 'fa-mobile-screen-button', 'Using the Android App',
      '• <b>Backup, invoice images and ledgers:</b> the Android share sheet opens; save the file to Files / Google Drive or send it to yourself.<br>' +
      '• <b>Print:</b> opens Android printing; choose <b>Save as PDF</b> or a printer.<br>' +
      '• <b>Pick contacts:</b> opens your phone contacts. After each pick the app asks <b>Yes</b> (pick another) or <b>Finish</b>.<br>' +
      '• <b>Voice input:</b> opens the Google speech window. It needs Google speech services and usually internet.<br>' +
      '• <b>Updating:</b> install the new APK over the old one; your data stays. Take a backup first. You can check the version at the bottom of <b>Contact Us</b>.'),
    _helpExtraCard('#6d28d9', '#ddd6fe', 'fa-flask', 'Sample Data',
      'On the very first run the app adds <b>10 sample products</b>, a sample customer and a sample supplier, all marked <b>(sample)</b>, so you can try it out. No invoices are created.<br>' +
      '• When you are ready, press <b>Delete sample data</b> on the Home page.<br>' +
      '• If sample items are used in an invoice, delete those test invoices first; then the button works.<br>' +
      '• Sample data is created only when the app is completely empty.'),
    _helpExtraCard('#7c3aed', '#ddd6fe', 'fa-clone', 'Same-name Items in Purchases (Merge Rule)',
      'When you record a purchase, the app checks whether the item is already in stock:<br>' +
      '• If the <b>name, category and buying price</b> are all the same, the quantity is added to that existing item.<br>' +
      '• If any of them differs (e.g. a men\'s and a women\'s "Trousers", or the same trousers at another price), a <b>separate item</b> is created.<br>' +
      '• If you enter a <b>factory barcode</b>, that barcode decides and the item is treated as the same one.<br>' +
      '💡 <b>Tip:</b> There are no separate "material" or "type" fields, so write them in the name (e.g. "Jeans straight-cut", "Cotton trousers"). If you leave the category empty, the item is saved as "no category" and is not merged with categorized items.<br>' +
      '🔧 <b>Fixing a mistake:</b> if a purchase was added to the wrong item, open that purchase invoice and tap <b>Save</b> without changes; stock moves to the right item.<br>' +
      '🧾 <b>In the sales invoice:</b> tapping the "Select product from list" box opens a list showing each item\'s <b>category, stock and selling price</b>, so same-name items are easy to tell apart. You can search it or narrow it with the category chips. If the name you type in the barcode/search box matches several similar items, the app no longer picks the first one silently; it asks you to choose from the list.<br>' +
      'Adding a product from the <b>Products</b> tab always creates a new item.'),
    _helpExtraCard('#0891b2', '#a5f3fc', 'fa-rotate', 'Editing & Deleting Invoices and Stock',
      '• <b>Sales:</b> saving an invoice reduces stock. Editing it corrects only the difference, and <b>deleting</b> a sales invoice returns the quantities to stock (it asks first).<br>' +
      '• <b>Purchases:</b> editing or deleting a purchase invoice adjusts the stock of the same items.<br>' +
      '• If you sell more than the stock, the app warns you. If you confirm, the invoice is saved and the stock becomes <b>negative</b> (you should fix the stock afterwards).<br>' +
      '• Purchase invoices created before this feature do not change stock when edited or deleted.'),
    _helpExtraCard('#be185d', '#fbcfe8', 'fa-user-pen', 'Customers & Suppliers: Rename, Duplicates, Delete',
      '• <b>Renaming</b> a customer or supplier updates the name in all of their invoices and ledger entries, and their balance stays correct.<br>' +
      '• <b>Duplicate names are not allowed.</b> For two people with the same name, add a city or number (e.g. "Ali Rezaei - Mashhad").<br>' +
      '• A customer or supplier who has invoices or ledger entries <b>cannot be deleted</b> (it would break your accounts); rename instead. One with no history can be deleted after confirmation.<br>' +
      '• Every customer and supplier has a <b>sequential ID</b> (1, 2, 3, ...). You can see it in the <b>file</b>, at the top of the <b>ledger</b> and next to the name in the lists, and you can search by typing the ID. The ID does not change when you rename, and the ID of a deleted record is never reused.'),
    _helpExtraCard('#15803d', '#bbf7d0', 'fa-floppy-disk', 'Backup, Restore & Moving to a New Phone',
      'Your store data is kept only inside this browser. Clearing browser data, uninstalling the app or changing phones erases it.<br>' +
      '1. <b>Back up:</b> More / Settings → <b>Backup & Restore</b> → <b>Export Backup File</b>. In the Android app the share sheet opens: save the file to Files / Google Drive or send it to yourself. The date of your last backup is shown under the button.<br>' +
      '2. Keep the file <b>outside the phone</b> too (your own Telegram chat, Google Drive, a computer).<br>' +
      '3. <b>Restore / new phone:</b> open the app → More / Settings → <b>Select Backup File (JSON)</b> and choose the file. Restoring <b>replaces</b> the current data (it asks first).<br>' +
      '4. If 7 days pass since your last backup, the app reminds you when it opens.'),
    _helpExtraCard('#0369a1', '#bae6fd', 'fa-mobile-screen', 'Installing the App & Working Offline',
      '• Open the app <b>online the first time</b> so everything is saved; after that it also works without internet.<br>' +
      '• Use the browser menu → <b>Add to Home screen</b> to open it like a normal app.<br>' +
      '• ⚠️ <b>Your data is tied to the app address.</b> Always open it with the same address (for example <b>http://localhost:8080</b>). If the address or port changes, the app looks empty — your data is not deleted, you are just looking in a different place.<br>' +
      '• After the app files are updated, close the app completely once and open it again.'),
    _helpExtraCard('#ea580c', '#fed7aa', 'fa-chart-pie', 'Store Analysis: How to Read the Numbers',
      '• Choose the period at the top: <b>Today, 7 days, 30 days or All</b>.<br>' +
      '• Sales and profit come from the invoices of that period. <b>Net profit = invoice profit − expenses of the period.</b><br>' +
      '• <b>Owed by customers / to suppliers</b> are the current account balances (not period-based). Tap a debtor to open their ledger.<br>' +
      '• <b>Low stock</b> means 5 or fewer units. <b>Stock value</b> = quantity × buying price.<br>' +
      '• <b>Slow movers</b> are items in stock that sold before but not in the last 30 days.<br>' +
      '• This section uses simple rules on your own data; it is not artificial intelligence, and nothing leaves your device.'),
    _helpExtraCard('#4f46e5', '#c7d2fe', 'fa-hashtag', 'Invoice Numbers (Sequential & Fixed)',
      '• Every sales invoice and every purchase invoice has a <b>sequential number</b> (1, 2, 3, ...). Sales and purchases are counted separately.<br>' +
      '• The number is <b>the same everywhere</b>: invoice lists, ledgers, preview, print and text messages.<br>' +
      '• Editing an invoice <b>does not change</b> its number, and deleting one does not shift the others. The number of a deleted invoice is not reused (gaps in the sequence are normal in accounting).<br>' +
      '• Older invoices were numbered in the order they were recorded. If you printed or sent an invoice earlier with the old 6-digit code (e.g. #14221), that code is shown as <b>"previously"</b> in the preview and can still be found by searching.<br>' +
      '• To find an invoice, type its number in the list search box (only that exact number is shown).<br>' +
      '• Tap an invoice code in a ledger to open that invoice.'),
    _helpExtraCard('#2563eb', '#bfdbfe', 'fa-file-lines', 'Proforma Invoice (Quote)',
      '• In the <b>Sales</b> tab, tap <b>"Proforma"</b> to prepare a price quote for a customer. The form is the same as the sales invoice, <b>without the financial part</b> (discount, received amount, payment method, balance, excess). Tap <b>"Issue"</b> to finish.<br>' +
      '• A proforma has <b>no effect</b> on the customer account (ledger), reports, profit or stock. It is stored separately and even items beyond the current stock can be quoted.<br>' +
      '• Proformas have their own sequence (1, 2, 3, ...) which does not use up sales invoice numbers. The preview, print, image and text share show the items with prices and the <b>total</b> only.<br>' +
      '• Issued proformas are listed above the sales list (tap the blue bar to open): view, edit, delete, or <b>convert to a sales invoice</b>. Converting opens a new invoice with the same items; stock and the customer account change only when you save that invoice, and the proforma is then marked "converted".'),
    _helpExtraCard('#dc2626', '#fecaca', 'fa-life-ring', 'Troubleshooting (Common Problems)',
      '• <b>"My data is gone!"</b> → You probably opened the app with a different address or port. Use your usual address; if it is still empty, restore your latest backup file.<br>' +
      '• <b>"Stock is wrong"</b> → open the related purchase/sales invoice and tap Save, or correct the quantity in the Products tab.<br>' +
      '• <b>"I can\'t delete a customer"</b> → they have invoices or ledger entries. Rename them instead.<br>' +
      '• <b>"The new version did not appear"</b> → close the app completely and open it again.<br>' +
      '• <b>"Data could not be saved" warning</b> → take a backup right now and delete large images to free space.')
  ] : [
    _helpExtraCard('#c62828', '#fecaca', 'fa-bell', 'هشدارها و اعلان‌ها',
      '• دکمهٔ <b>هشدارها</b> در نوار بالا، کم‌موجودی، بدهی زیاد مشتری، طلب زیاد تأمین‌کننده و چک‌های نزدیک سررسید را نشان می‌دهد.<br>• برای هشدار چک، تاریخ سررسید را مثل <b>۱۴۰۵/۱۱/۱۵</b> بنویسید. بعد از وصول یا پرداخت چک، <b>انجام شد</b> را بزنید.<br>• حدها را از <b>تنظیمات هشدار</b> داخل همان پنجره تغییر دهید.<br>• اعلان اندروید فقط در برنامهٔ نصب‌شده و با اجازهٔ اعلان کار می‌کند. در بعضی گوشی‌ها (مثل شیائومی) «اجرای خودکار» را هم روشن کنید.'),
    _helpExtraCard('#7c3aed', '#ddd6fe', 'fa-palette', 'تم‌های برنامه',
      '• دکمهٔ <b>تم</b> را در نوار بالا بزنید و یکی از پنج تم را انتخاب کنید. انتخاب شما ذخیره می‌شود.<br>• تم <b>شب</b> تیره است. فاکتور برای چاپ خوانا، روشن می‌ماند.'),
    _helpExtraCard('#c2410c', '#fed7aa', 'fa-layer-group', 'پرداخت و دریافت ترکیبی (چند روش در یک فاکتور)',
      'در فاکتور فروش و خرید می‌توانی <b>چند روش را هم‌زمان انتخاب کنی</b>؛ با لمس هر روش اضافه می‌شود و با لمس دوباره برداشته می‌شود.<br>' +
      '• برای هر روشِ انتخاب‌شده یک کادر <b>مبلغ</b> و کادرهای اطلاعات خودش (کد پیگیری، شماره چک و...) باز می‌شود.<br>' +
      '• کادر <b>دریافتی / پرداختی</b> خودکار جمع مبلغ‌ها می‌شود. اگر جمع از مبلغ فاکتور بیشتر باشد، ثبت انجام نمی‌شود.<br>' +
      '• باقی‌مانده به‌صورت <b>نسیه</b> ثبت می‌شود (باید مشتری یا تأمین‌کننده انتخاب شده باشد).<br>' +
      '• برای چک دوم دکمهٔ <b>+ چک دیگر</b> را بزن.<br>' +
      '• در <b>دفتر مشتری و تأمین‌کننده</b> هم هنگام ثبت تسویه همین‌طور است (نسیه در آنجا نیست). <b>مازاد</b> را جداگانه و با یک روش ثبت کن.<br>' +
      '• ترتیب پیش‌فرض: کارت‌خوان (پوز)، کارت‌به‌کارت، چک، نقد، نسیه. نام روش‌ها و کادرهایشان را از «تنظیمات ← مدیریت انواع دریافت و پرداخت» می‌توانی تغییر بدهی.<br>' +
      '• در فاکتور چاپی، پیام متنی و تصویر، هر روش با مبلغش در یک خط جدا نوشته می‌شود.'),
    _helpExtraCard('#0f766e', '#99f6e4', 'fa-mobile-screen-button', 'کار با نسخهٔ اندروید برنامه',
      '• <b>پشتیبان‌گیری، تصویر فاکتور و دفتر حساب:</b> پنجرهٔ اشتراک‌گذاری اندروید باز می‌شود؛ فایل را در «فایل‌ها» یا Google Drive ذخیره کن یا برای خودت بفرست.<br>' +
      '• <b>چاپ:</b> چاپ اندروید باز می‌شود؛ <b>ذخیره به‌صورت PDF</b> یا چاپگر را انتخاب کن.<br>' +
      '• <b>انتخاب مخاطبین:</b> دفترچه تلفن باز می‌شود. بعد از هر انتخاب می‌پرسد <b>بله</b> (مخاطب دیگر) یا <b>پایان</b>.<br>' +
      '• <b>ورودی صوتی:</b> پنجرهٔ تشخیص گفتار گوگل باز می‌شود؛ به سرویس گفتار گوگل و معمولاً اینترنت نیاز دارد.<br>' +
      '• <b>به‌روزرسانی:</b> APK جدید را روی نسخهٔ قبلی نصب کن؛ اطلاعاتت می‌ماند. قبلش پشتیبان بگیر. شماره نسخه را پایین «تماس با ما» می‌بینی.'),
    _helpExtraCard('#6d28d9', '#ddd6fe', 'fa-flask', 'اطلاعات نمونه',
      'در اولین اجرا، برنامه <b>۱۰ کالای نمونه</b>، یک مشتری و یک تأمین‌کنندهٔ نمونه با نشان <b>(نمونه)</b> اضافه می‌کند تا بتوانی برنامه را امتحان کنی. هیچ فاکتوری ساخته نمی‌شود.<br>' +
      '• وقتی آماده شدی، در صفحهٔ خانه دکمهٔ <b>حذف اطلاعات نمونه</b> را بزن.<br>' +
      '• اگر کالا یا طرف‌حساب نمونه در فاکتوری استفاده شده باشد، اول آن فاکتورهای آزمایشی را حذف کن؛ بعد دکمه کار می‌کند.<br>' +
      '• اطلاعات نمونه فقط وقتی ساخته می‌شود که برنامه کاملاً خالی باشد.'),
    _helpExtraCard('#7c3aed', '#ddd6fe', 'fa-clone', 'کالاهای هم‌نام در ثبت خرید (قاعده‌ی ادغام)',
      'وقتی کالایی را در فاکتور خرید ثبت می‌کنی، برنامه بررسی می‌کند آن کالا قبلاً در انبار هست یا نه:<br>' +
      '• اگر <b>نام، دسته‌بندی و قیمت خرید</b> هر سه یکی باشند، تعداد خرید به موجودی همان کالا اضافه می‌شود.<br>' +
      '• اگر حتی یکی فرق کند (مثلاً «شلوار» مردانه و «شلوار» زنانه، یا همان شلوار با قیمت دیگر)، یک <b>کالای جدا</b> ساخته می‌شود.<br>' +
      '• اگر <b>بارکد کارخانه‌ای</b> وارد کنی، همان بارکد تعیین‌کننده است و کالا یکی حساب می‌شود.<br>' +
      '💡 <b>نکته:</b> فیلد جداگانه‌ای برای «جنس» و «نوع» نیست؛ آن‌ها را داخل نام بنویس (مثلاً «شلوار جین راسته»، «شلوار کتان»). اگر دسته را خالی بگذاری، کالا «بدون دسته» ثبت می‌شود و با کالاهای دسته‌دار یکی نمی‌شود.<br>' +
      '🔧 <b>اصلاح اشتباه:</b> اگر خریدی روی کالای دیگری اضافه شد، فاکتور همان خرید را باز کن و بدون تغییر <b>ذخیره</b> بزن؛ موجودی در جای درست قرار می‌گیرد.<br>' +
      '🧾 <b>در فاکتور فروش:</b> با لمس کادر «انتخاب کالا از لیست»، فهرستی باز می‌شود که برای هر کالا <b>دسته‌بندی، موجودی و قیمت فروش</b> را نشان می‌دهد؛ پس کالاهای هم‌نام راحت تفکیک می‌شوند. می‌توانی در آن جستجو کنی یا با چیپس دسته‌بندی، فهرست را محدود کنی. اگر در کادر جستجوی بارکد نام کالایی را بنویسی که چند کالای مشابه دارد، برنامه خودش اولی را انتخاب نمی‌کند و از تو می‌خواهد از فهرست انتخاب کنی.<br>' +
      'ثبت کالا از تب <b>کالاها</b> همیشه یک کالای جدید می‌سازد.'),
    _helpExtraCard('#0891b2', '#a5f3fc', 'fa-rotate', 'ویرایش و حذف فاکتور و اثر آن روی موجودی',
      '• <b>فروش:</b> با ثبت فاکتور، تعداد از موجودی کم می‌شود. ویرایش فاکتور فقط تفاوت را اصلاح می‌کند و <b>حذف فاکتور فروش</b>، تعداد را به انبار برمی‌گرداند (قبلش تأیید می‌گیرد).<br>' +
      '• <b>خرید:</b> ویرایش یا حذف فاکتور خرید، موجودی همان کالاها را اصلاح می‌کند.<br>' +
      '• اگر بیشتر از موجودی بفروشی، برنامه هشدار می‌دهد. با تأیید تو فاکتور ثبت می‌شود و موجودی <b>منفی</b> می‌شود (بعداً باید موجودی را اصلاح کنی).<br>' +
      '• فاکتورهای خرید قدیمی (قبل از این قابلیت) هنگام ویرایش یا حذف، موجودی را تغییر نمی‌دهند.'),
    _helpExtraCard('#be185d', '#fbcfe8', 'fa-user-pen', 'مشتری و تأمین‌کننده: تغییر نام، نام تکراری و حذف',
      '• <b>تغییر نام</b> مشتری یا تأمین‌کننده، نام او را در همه‌ی فاکتورها و تراکنش‌هایش هم عوض می‌کند و مانده‌ی حسابش درست می‌ماند.<br>' +
      '• <b>نام تکراری مجاز نیست.</b> برای دو نفر هم‌نام، شهر یا شماره اضافه کن (مثلاً «علی رضایی - مشهد»).<br>' +
      '• مشتری یا تأمین‌کننده‌ای که فاکتور یا تراکنش دارد <b>حذف نمی‌شود</b> (حساب‌ها به‌هم می‌ریزد)؛ به‌جای حذف، نامش را ویرایش کن. اگر هیچ سابقه‌ای ندارد، با تأیید حذف می‌شود.<br>' +
      '• هر مشتری و تأمین‌کننده یک <b>شناسه‌ی پیاپی</b> دارد (۱، ۲، ۳، ...). آن را در <b>پرونده</b>، بالای <b>دفتر حساب</b> و کنار نام در لیست‌ها می‌بینی و می‌توانی در کادر جستجو شناسه را بنویسی. شناسه با تغییر نام عوض نمی‌شود و شناسه‌ی حذف‌شده دوباره استفاده نمی‌شود.'),
    _helpExtraCard('#15803d', '#bbf7d0', 'fa-floppy-disk', 'پشتیبان‌گیری، بازیابی و انتقال به گوشی جدید',
      'اطلاعات مغازه فقط داخل همین مرورگر ذخیره می‌شود. پاک‌کردن اطلاعات مرورگر، حذف برنامه یا عوض‌کردن گوشی آن را از بین می‌برد.<br>' +
      '۱. <b>پشتیبان‌گیری:</b> «بیشتر / تنظیمات» ← <b>پشتیبان‌گیری و بازیابی</b> ← <b>ذخیره فایل پشتیبان (Backup)</b>. در نسخهٔ اندروید پنجرهٔ اشتراک‌گذاری باز می‌شود؛ فایل را در «فایل‌ها» یا Google Drive ذخیره کن یا برای خودت بفرست. تاریخ آخرین پشتیبان زیر همین دکمه نوشته می‌شود.<br>' +
      '۲. فایل را <b>بیرون از گوشی</b> هم نگه دار (تلگرام خودت، Google Drive، کامپیوتر).<br>' +
      '۳. <b>بازیابی / گوشی جدید:</b> برنامه را باز کن ← «بیشتر / تنظیمات» ← <b>انتخاب فایل پشتیبان (JSON)</b> و فایل را انتخاب کن. بازیابی اطلاعات فعلی را با فایل <b>جایگزین</b> می‌کند (قبلش تأیید می‌گیرد).<br>' +
      '۴. اگر ۷ روز از آخرین پشتیبان بگذرد، برنامه هنگام باز شدن یادآوری می‌کند.'),
    _helpExtraCard('#0369a1', '#bae6fd', 'fa-mobile-screen', 'نصب برنامه و کار بدون اینترنت',
      '• بار اول برنامه را <b>با اینترنت</b> باز کن تا همه‌چیز ذخیره شود؛ از آن به بعد بدون اینترنت هم کار می‌کند.<br>' +
      '• از منوی مرورگر گزینه‌ی <b>افزودن به صفحه اصلی (Add to Home screen)</b> را بزن تا مثل یک برنامه‌ی معمولی باز شود.<br>' +
      '• ⚠️ <b>اطلاعات تو به «آدرس» برنامه وابسته است.</b> همیشه با همان آدرس همیشگی وارد شو (مثلاً <b>http://localhost:8080</b>). اگر آدرس یا شماره پورت عوض شود، برنامه خالی به نظر می‌رسد؛ اطلاعات پاک نشده، فقط جای دیگری را نگاه می‌کنی.<br>' +
      '• بعد از به‌روزرسانی فایل‌های برنامه، یک‌بار آن را کاملاً ببند و دوباره باز کن.'),
    _helpExtraCard('#ea580c', '#fed7aa', 'fa-chart-pie', 'تحلیل فروشگاه: اعداد را چطور بخوانم؟',
      '• بازه را بالای صفحه انتخاب کن: <b>امروز، ۷ روز، ۳۰ روز یا همه</b>.<br>' +
      '• فروش و سود از فاکتورهای همان بازه محاسبه می‌شود. <b>سود خالص = سود فاکتورها − هزینه‌های ثبت‌شده در همان بازه.</b><br>' +
      '• <b>طلب از مشتریان و بدهی به تأمین‌کنندگان</b> مانده‌ی فعلی حساب‌هاست (به بازه ربطی ندارد). روی نام بدهکار بزنی، دفتر حسابش باز می‌شود.<br>' +
      '• <b>کم‌موجودی</b> یعنی ۵ عدد یا کمتر. <b>ارزش انبار</b> = موجودی × قیمت خرید.<br>' +
      '• <b>کالای راکد</b> کالایی است که موجودی دارد و قبلاً فروخته شده ولی در ۳۰ روز اخیر فروش نداشته.<br>' +
      '• این بخش با قواعد ساده روی اطلاعات خود تو کار می‌کند؛ هوش مصنوعی نیست و هیچ اطلاعاتی از گوشی بیرون نمی‌رود.'),
    _helpExtraCard('#4f46e5', '#c7d2fe', 'fa-hashtag', 'شماره فاکتور (پیاپی و ثابت)',
      '• هر فاکتور فروش و هر فاکتور خرید یک <b>شماره‌ی پیاپی</b> دارد (۱، ۲، ۳، ...). شماره‌ی فروش و خرید جدا از هم شمرده می‌شود.<br>' +
      '• این شماره <b>در همه‌جا یکی است</b>: لیست فاکتورها، دفتر حساب، پیش‌نمایش، چاپ و پیام متنی.<br>' +
      '• شماره با ویرایش فاکتور <b>عوض نمی‌شود</b> و با حذف یک فاکتور، شماره‌ی بقیه جابه‌جا نمی‌شود. شماره‌ی فاکتور حذف‌شده هم دوباره استفاده نمی‌شود (افتادن فاصله در شماره‌ها در حسابداری طبیعی است).<br>' +
      '• فاکتورهای قدیمی به ترتیب ثبت شماره گرفتند. اگر قبلاً فاکتوری را با کد ۶ رقمی قدیمی (مثلاً #۱۴۲۲۱) چاپ یا ارسال کرده‌ای، آن عدد در پیش‌نمایش با عنوان <b>«شماره قبلی»</b> نوشته می‌شود و در جستجو هم پیدا می‌شود.<br>' +
      '• برای پیدا کردن فاکتور، شماره‌اش را در کادر جستجوی لیست بنویس (فقط همان شماره نمایش داده می‌شود).<br>' +
      '• روی کد فاکتور در دفتر حساب بزنی، همان فاکتور باز می‌شود.'),
    _helpExtraCard('#2563eb', '#bfdbfe', 'fa-file-lines', 'پیش‌فاکتور',
      '• در تب <b>فروش</b>، دکمه‌ی <b>«پیش‌فاکتور»</b> را بزنید تا برای مشتری برآورد قیمت بسازید. فرم همان فرم فاکتور فروش است، <b>بدون بخش مالی</b> (تخفیف، دریافتی، نوع دریافت، مانده و مازاد). برای پایان، <b>«صدور»</b> را بزنید.<br>' +
      '• پیش‌فاکتور <b>هیچ اثری</b> روی دفتر حساب مشتری، گزارش‌ها، سود و موجودی انبار ندارد. جدا ذخیره می‌شود و حتی اقلامی بیشتر از موجودی فعلی هم می‌توان در آن آورد.<br>' +
      '• پیش‌فاکتورها شماره‌ی پیاپی مخصوص خودشان را دارند (۱، ۲، ۳، ...) و شماره‌ی فاکتورهای فروش را مصرف نمی‌کنند. در پیش‌نمایش، چاپ، تصویر و پیام متنی، اقلام با قیمت و فقط <b>جمع کل</b> نمایش داده می‌شود.<br>' +
      '• پیش‌فاکتورهای صادرشده بالای لیست فروش نمایش داده می‌شوند (نوار آبی را لمس کنید): مشاهده، ویرایش، حذف یا <b>تبدیل به فاکتور فروش</b>. تبدیل، یک فاکتور جدید با همان اقلام باز می‌کند؛ موجودی و حساب مشتری فقط با ذخیره‌ی آن فاکتور تغییر می‌کنند و پیش‌فاکتور «تبدیل‌شده» علامت می‌خورد.'),
    _helpExtraCard('#dc2626', '#fecaca', 'fa-life-ring', 'مشکلات رایج و راه‌حل',
      '• <b>«اطلاعاتم نیست!»</b> ← احتمالاً با آدرس یا پورت دیگری وارد شده‌ای. با آدرس همیشگی باز کن؛ اگر هنوز خالی بود، آخرین فایل پشتیبان را بازیابی کن.<br>' +
      '• <b>«موجودی کالا درست نیست»</b> ← فاکتور خرید یا فروش مربوط را باز کن و ذخیره بزن، یا تعداد را در تب کالاها اصلاح کن.<br>' +
      '• <b>«نمی‌توانم مشتری را حذف کنم»</b> ← فاکتور یا تراکنش دارد؛ به‌جای حذف، نامش را ویرایش کن.<br>' +
      '• <b>«نسخه‌ی جدید اعمال نشد»</b> ← برنامه را کاملاً ببند و دوباره باز کن.<br>' +
      '• <b>هشدار «اطلاعات ذخیره نشد»</b> ← همین حالا پشتیبان بگیر و عکس‌های حجیم را حذف کن تا فضا آزاد شود.')
  ];

  var searchBox = '<div id="help-search-wrap" style="margin-bottom:10px;">' +
    '<input type="search" id="help-search-input" placeholder="' + (isEn ? '🔍 Search the guide...' : '🔍 جستجو در راهنما...') + '" ' +
    'style="width:100%; box-sizing:border-box; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-family:inherit; font-size:0.82rem; background:#f8fafc; outline:none;"></div>';

  container.insertAdjacentHTML('afterbegin', searchBox);
  container.insertAdjacentHTML('beforeend', heading + cards.join(''));
  var inp = document.getElementById('help-search-input');
  if (inp) inp.addEventListener('input', function() { _helpFilter(inp.value); });
}

function loadHelpContent() {
  _loadHelpContentBase();
  try { _appendHelpExtras(); } catch (e) { console.error(e); }
}

window.renderHelpModal = loadHelpContent;

// ==========================================
// تحلیل فروشگاه (دستیار) - محاسبات ساده و آفلاین روی اطلاعات خود فروشگاه
// توجه: این بخش هوش مصنوعی نیست؛ فقط با قواعد روشن از داده‌های ثبت‌شده، آمار و هشدار می‌سازد.
// ==========================================
var _aiPeriod = '30days';
var AI_LOW_STOCK_LIMIT = 5;        // هماهنگ با نشان موجودی صفحه فروش و گزارش تنظیمات
var AI_SLOW_DAYS = 30;

function _aiSetPeriod(p) {
  _aiPeriod = p;
  renderAiAssistantContent();
}

function renderAiAssistantContent() {
  const aiBody = document.getElementById('ai-content-body');
  if (!aiBody) return;

  const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
  const dict = (typeof translations !== 'undefined' && translations[currentLang]) ? translations[currentLang] : {};
  const unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');
  const qtyUnitStr = dict['unit_qty'] || (isEn ? 'pcs' : 'عدد');
  const formatNum = (typeof window.fmt === 'function')
    ? window.fmt
    : function(n) { return Number(n || 0).toLocaleString(isEn ? 'en-US' : 'fa-IR'); };
  const esc = (typeof escHtml === 'function') ? escHtml : function(s) {
    return String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  const money = function(n) { return formatNum(Math.round(Number(n) || 0)) + ' ' + unitStr; };

  const T = isEn ? {
    title: '📊 Store Status & Analysis',
    periods: { 'today': 'Today', '7days': '7 days', '30days': '30 days', 'all': 'All' },
    capPeriod: 'In the selected period', capNow: 'Current status',
    sales: 'Sales', net: 'Net profit', expenses: 'Expenses', invoices: 'Sales invoices',
    recv: 'Owed by customers', pay: 'Owed to suppliers', stockVal: 'Stock value (at cost)', stockQty: 'Total stock qty',
    tipsTitle: '💡 What needs attention', debtorsTitle: '👥 Top customers who owe you',
    lowTitle: '📦 Low stock (' + formatNum(AI_LOW_STOCK_LIMIT) + ' or fewer)', bestTitle: '🏆 Best sellers in this period',
    slowTitle: '🐌 Slow movers (no sale in ' + formatNum(AI_SLOW_DAYS) + ' days)', slowNote: 'Money tied up in stock, sorted by value.',
    more: function(n) { return '… and ' + n + ' more'; },
    left: function(q) { return q + ' left'; }, sold: function(q) { return q + ' sold'; },
    tapHint: 'Tap a name to open the ledger.',
    note: 'ℹ️ This section is calculated with simple rules from your own data. It is not artificial intelligence, and nothing leaves your device.',
    shortcuts: '📌 Helpful Shortcuts:',
    sc1: 'In Expense entry, you can use <b>Voice Input</b> or <b>Paste SMS</b>.',
    sc2: 'In Products and Sales, use the <b>Barcode Scanner</b> for faster entry.',
    counts: function(a, b, c) { return 'Recorded: <b>' + a + '</b> sales, <b>' + b + '</b> purchases, <b>' + c + '</b> expenses.'; },
    tNoData: 'No products or invoices yet. Start by adding customers and products; the analysis fills in as you work.',
    tNeg: function(names) { return '⛔ Negative stock: ' + names + '. Fix the stock (edit the product or the related invoice).'; },
    tBackupNever: 'You have never taken a backup. Your data lives only in this browser. Take a backup now from More / Settings.',
    tBackupOld: function(d) { return 'Your last backup is ' + d + ' days old. Take a new one from More / Settings.'; },
    tLoss: 'Expenses exceed profit in this period. Review your expenses and product margins.',
    tLow: function(n) { return n + ' item(s) are running low. Consider a new purchase.'; },
    tBelow: function(names) { return 'Selling price is not above buying price for: ' + names + '. Check their prices.'; },
    tDebtor: function(n, a) { return 'Your largest receivable is from ' + n + ' (' + a + ').'; },
    tSlow: function(n) { return n + ' item(s) have not sold recently; consider a discount or promotion.'; },
    tOk: 'Everything looks healthy. Keep taking regular backups.'
  } : {
    title: '📊 وضعیت و تحلیل فروشگاه',
    periods: { 'today': 'امروز', '7days': '۷ روز', '30days': '۳۰ روز', 'all': 'همه' },
    capPeriod: 'در بازه‌ی انتخابی', capNow: 'وضعیت فعلی',
    sales: 'فروش', net: 'سود خالص', expenses: 'هزینه‌ها', invoices: 'فاکتور فروش',
    recv: 'طلب از مشتریان', pay: 'بدهی به تأمین‌کنندگان', stockVal: 'ارزش انبار (به قیمت خرید)', stockQty: 'موجودی کل انبار',
    tipsTitle: '💡 مواردی که باید به آن‌ها توجه کنی', debtorsTitle: '👥 بیشترین بدهکاران به شما',
    lowTitle: '📦 کم‌موجودی (' + formatNum(AI_LOW_STOCK_LIMIT) + ' عدد یا کمتر)', bestTitle: '🏆 پرفروش‌ترین‌ها در این بازه',
    slowTitle: '🐌 کالاهای راکد (بدون فروش در ' + formatNum(AI_SLOW_DAYS) + ' روز اخیر)', slowNote: 'سرمایه‌ی خوابیده در انبار، به ترتیب ارزش.',
    more: function(n) { return '… و ' + n + ' مورد دیگر'; },
    left: function(q) { return q + ' مانده'; }, sold: function(q) { return q + ' فروش'; },
    tapHint: 'روی نام بزنید تا دفتر حساب باز شود.',
    note: 'ℹ️ این بخش با محاسبه‌ی ساده روی اطلاعات خودت ساخته می‌شود و هوش مصنوعی نیست؛ هیچ اطلاعاتی از گوشی بیرون نمی‌رود.',
    shortcuts: '📌 میانبرهای کاربردی:',
    sc1: 'در ثبت هزینه می‌توانید از <b>ورودی صوتی</b> یا <b>الصاق پیامک</b> استفاده کنید.',
    sc2: 'در ثبت کالا و فروش می‌توانید از <b>اسکنر بارکد</b> برای سرعت بیشتر بهره ببرید.',
    counts: function(a, b, c) { return 'آمار ثبت‌شده: <b>' + a + '</b> فاکتور فروش، <b>' + b + '</b> فاکتور خرید و <b>' + c + '</b> هزینه.'; },
    tNoData: 'هنوز کالا یا فاکتوری ثبت نشده است. ابتدا مشتری‌ها و کالاها را وارد کن؛ با کار کردن، این تحلیل کامل می‌شود.',
    tNeg: function(names) { return '⛔ موجودی منفی: ' + names + '. موجودی را اصلاح کن (ویرایش کالا یا فاکتور مربوط).'; },
    tBackupNever: 'هنوز هیچ پشتیبانی نگرفته‌ای. اطلاعات فقط داخل همین مرورگر است. همین حالا از «بیشتر / تنظیمات» پشتیبان بگیر.',
    tBackupOld: function(d) { return 'آخرین پشتیبان شما ' + d + ' روز پیش بوده است. از «بیشتر / تنظیمات» پشتیبان تازه بگیر.'; },
    tLoss: 'در این بازه، هزینه‌ها از سود فروش بیشتر بوده است. هزینه‌ها و حاشیه‌ی سود کالاها را بررسی کن.',
    tLow: function(n) { return n + ' قلم کالا رو به اتمام است؛ خرید جدید ثبت کن.'; },
    tBelow: function(names) { return 'قیمت فروش بالاتر از قیمت خرید نیست: ' + names + '. قیمت‌هایشان را بررسی کن.'; },
    tDebtor: function(n, a) { return 'بیشترین طلب شما از ' + n + ' است (' + a + ').'; },
    tSlow: function(n) { return n + ' قلم کالا اخیراً فروش نرفته؛ تخفیف یا تبلیغ برایشان در نظر بگیر.'; },
    tOk: 'همه‌چیز در وضعیت مناسبی است. پشتیبان‌گیری منظم را فراموش نکن.'
  };

  const asArr = function(v) { return Array.isArray(v) ? v : []; };
  const safeDb = (typeof window.db !== 'undefined' && window.db) ? window.db : {};
  const allSales = asArr(safeDb.sales), allPurch = asArr(safeDb.purchases), allExp = asArr(safeDb.expenses);
  const products = asArr(safeDb.products), customers = asArr(safeDb.customers), suppliers = asArr(safeDb.suppliers);

  const period = (_aiPeriod in T.periods) ? _aiPeriod : '30days';
  const filt = (typeof _filterItemsByPeriod === 'function') ? _filterItemsByPeriod : function(list) { return list; };
  const sales = filt(allSales, period);
  const expenses = filt(allExp, period);

  // ---- اعداد بازه (همان تعریف‌های صفحه «گزارش‌ها»)
  let totalSales = 0, grossProfit = 0, totalExpenses = 0;
  sales.forEach(function(s) { totalSales += Number(s.subtotal || s.total || 0); grossProfit += Number(s.profit || 0); });
  expenses.forEach(function(e) { totalExpenses += Number(e.amount || 0); });
  const netProfit = grossProfit - totalExpenses;

  // ---- وضعیت فعلی
  let receivable = 0, payable = 0;
  customers.forEach(function(c) { if (Number(c.debt) > 0) receivable += Number(c.debt); });
  suppliers.forEach(function(s) { if (Number(s.debt) > 0) payable += Number(s.debt); });
  const topDebtors = customers.filter(function(c) { return Number(c.debt) > 0; })
    .sort(function(a, b) { return Number(b.debt) - Number(a.debt); }).slice(0, 3);

  let stockQty = 0, stockValue = 0;
  const negative = [], low = [], priceBelow = [];
  products.forEach(function(p) {
    const q = Number(p.qty !== undefined ? p.qty : p.stock) || 0;
    if (q > 0) { stockQty += q; stockValue += q * (Number(p.buyPrice) || 0); }
    if (q < 0) negative.push(p);
    else if (q > 0 && q <= AI_LOW_STOCK_LIMIT) low.push(p);
    if (Number(p.price) > 0 && Number(p.buyPrice) > 0 && Number(p.price) <= Number(p.buyPrice)) priceBelow.push(p);
  });
  low.sort(function(a, b) { return Number(a.qty) - Number(b.qty); });

  // ---- پرفروش‌ها (در بازه) و کالاهای راکد (کل سابقه)
  const dayStart = (typeof _parseDateToDayStart === 'function') ? _parseDateToDayStart : function() { return null; };
  const nowD = new Date();
  const todayStart = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate()).getTime();
  const sold = {};
  sales.forEach(function(s) {
    asArr(s.items).forEach(function(it) {
      const key = (it.productId !== undefined && it.productId !== null) ? 'p' + it.productId : 'n' + (it.name || '');
      if (!sold[key]) sold[key] = { name: it.name || '', qty: 0, amount: 0 };
      sold[key].qty += Number(it.qty) || 0;
      sold[key].amount += (Number(it.qty) || 0) * (Number(it.unitPrice) || 0);
    });
  });
  const best = Object.keys(sold).map(function(k) { return sold[k]; })
    .sort(function(a, b) { return b.qty - a.qty; }).slice(0, 3);

  const lastSale = {};
  allSales.forEach(function(s) {
    const d = dayStart(s.date || s.timestamp || s.createdAt);
    if (d === null) return;
    asArr(s.items).forEach(function(it) {
      if (it.productId === undefined || it.productId === null) return;
      const k = String(it.productId);
      if (lastSale[k] === undefined || d > lastSale[k]) lastSale[k] = d;
    });
  });
  const slow = products.filter(function(p) {
    const q = Number(p.qty) || 0, ls = lastSale[String(p.id)];
    return q > 0 && ls !== undefined && Math.round((todayStart - ls) / 86400000) >= AI_SLOW_DAYS;
  }).sort(function(a, b) {
    return (Number(b.qty) * (Number(b.buyPrice) || 0)) - (Number(a.qty) * (Number(a.buyPrice) || 0));
  }).slice(0, 4);
  const slowTotalCount = products.filter(function(p) {
    const q = Number(p.qty) || 0, ls = lastSale[String(p.id)];
    return q > 0 && ls !== undefined && Math.round((todayStart - ls) / 86400000) >= AI_SLOW_DAYS;
  }).length;

  // ---- پشتیبان
  let lastBackup = 0;
  try { lastBackup = parseInt(localStorage.getItem('frooshyar_last_backup_v1'), 10) || 0; } catch (e) {}
  const hasData = (allSales.length + allPurch.length + products.length + customers.length + suppliers.length + allExp.length) > 0;

  // ---- توصیه‌ها (به ترتیب اهمیت)
  const tips = [];
  const namesOf = function(list) {
    return list.slice(0, 3).map(function(p) { return esc(p.name); }).join('، ') + (list.length > 3 ? (isEn ? ', …' : ' و …') : '');
  };
  if (!hasData) tips.push({ lv: 'info', t: T.tNoData });
  if (negative.length) tips.push({ lv: 'danger', t: T.tNeg(namesOf(negative)) });
  if (hasData && !lastBackup) tips.push({ lv: 'warn', t: T.tBackupNever });
  else if (hasData && (Date.now() - lastBackup) >= 7 * 86400000) tips.push({ lv: 'warn', t: T.tBackupOld(formatNum(Math.floor((Date.now() - lastBackup) / 86400000))) });
  if (sales.length > 0 && netProfit < 0) tips.push({ lv: 'warn', t: T.tLoss });
  if (low.length) tips.push({ lv: 'warn', t: T.tLow(formatNum(low.length)) });
  if (priceBelow.length) tips.push({ lv: 'warn', t: T.tBelow(namesOf(priceBelow)) });
  if (topDebtors.length) tips.push({ lv: 'info', t: T.tDebtor(esc(topDebtors[0].name), money(topDebtors[0].debt)) });
  if (slowTotalCount) tips.push({ lv: 'info', t: T.tSlow(formatNum(slowTotalCount)) });
  if (hasData && tips.every(function(x) { return x.lv === 'info'; })) tips.push({ lv: 'ok', t: T.tOk });

  const lvStyle = {
    danger: 'background:#fef2f2; border-color:#fecaca; color:#991b1b;',
    warn: 'background:#fffbeb; border-color:#fde68a; color:#92400e;',
    info: 'background:#eff6ff; border-color:#bfdbfe; color:#1e3a8a;',
    ok: 'background:#f0fdf4; border-color:#bbf7d0; color:#166534;'
  };

  // ---- ساخت HTML
  const box = function(label, value, bg, bd, c1, c2) {
    return '<div style="background:' + bg + '; border:1px solid ' + bd + '; border-radius:10px; padding:8px; text-align:center;">' +
      '<div style="font-size:0.7rem; color:' + c1 + ';">' + label + '</div>' +
      '<div style="font-size:0.84rem; font-weight:bold; color:' + c2 + '; word-break:break-word;">' + value + '</div></div>';
  };
  const secTitle = function(txt) { return '<div style="font-weight:bold; font-size:0.8rem; color:#334155; margin:12px 0 6px;">' + txt + '</div>'; };
  const row = function(left, right, attrs) {
    return '<div ' + (attrs || '') + ' style="display:flex; justify-content:space-between; align-items:center; gap:8px; background:#fff; border:1px solid #e2e8f0; border-radius:8px; padding:7px 10px; margin-bottom:5px; font-size:0.78rem;' + (attrs ? ' cursor:pointer;' : '') + '">' +
      '<span style="min-width:0; overflow:hidden; text-overflow:ellipsis;">' + left + '</span><b style="white-space:nowrap;">' + right + '</b></div>';
  };

  let html = '<div style="background:#fdf2f8; border:1.5px dashed var(--primary); border-radius:12px; padding:9px; margin-bottom:10px; font-size:0.82rem; color:#831843; font-weight:bold; text-align:center;">' + T.title + '</div>';

  html += '<div style="display:flex; gap:6px; margin-bottom:10px;">';
  ['today', '7days', '30days', 'all'].forEach(function(p) {
    const on = (p === period);
    html += '<button type="button" data-ai-period="' + p + '" style="flex:1; padding:6px 4px; border-radius:999px; font-size:0.76rem; font-family:inherit; cursor:pointer; border:1.5px solid ' + (on ? 'var(--primary)' : '#cbd5e1') + '; background:' + (on ? 'var(--primary)' : '#fff') + '; color:' + (on ? '#fff' : '#475569') + '; font-weight:' + (on ? '700' : '500') + ';">' + T.periods[p] + '</button>';
  });
  html += '</div>';

  html += '<div style="font-size:0.72rem; color:#64748b; margin-bottom:4px;">' + T.capPeriod + '</div>';
  html += '<div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:8px; margin-bottom:8px;">' +
    box(T.sales, money(totalSales), '#f0fdf4', '#bbf7d0', '#15803d', '#166534') +
    box(T.net, money(netProfit), '#eff6ff', '#bfdbfe', '#1d4ed8', netProfit >= 0 ? '#1e40af' : '#b91c1c') +
    box(T.expenses, money(totalExpenses), '#fffbeb', '#fde68a', '#b45309', '#92400e') +
    box(T.invoices, formatNum(sales.length), '#faf5ff', '#e9d5ff', '#7e22ce', '#6b21a8') + '</div>';

  html += '<div style="font-size:0.72rem; color:#64748b; margin-bottom:4px;">' + T.capNow + '</div>';
  html += '<div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:8px; margin-bottom:6px;">' +
    box(T.recv, money(receivable), '#fef2f2', '#fecaca', '#b91c1c', '#991b1b') +
    box(T.pay, money(payable), '#fff7ed', '#fed7aa', '#c2410c', '#9a3412') +
    box(T.stockVal, money(stockValue), '#f0f9ff', '#bae6fd', '#0369a1', '#075985') +
    box(T.stockQty, formatNum(stockQty) + ' ' + qtyUnitStr, '#f8fafc', '#e2e8f0', '#475569', '#334155') + '</div>';

  if (tips.length) {
    html += secTitle(T.tipsTitle);
    tips.slice(0, 5).forEach(function(x) {
      html += '<div style="' + lvStyle[x.lv] + ' border:1px solid; border-radius:10px; padding:8px 10px; margin-bottom:6px; font-size:0.78rem; line-height:1.7;">' + x.t + '</div>';
    });
  }

  if (topDebtors.length) {
    html += secTitle(T.debtorsTitle);
    topDebtors.forEach(function(c) {
      html += row(esc(c.name), money(c.debt), 'data-ledger-name="' + esc(c.name) + '" data-ledger-type="customer"');
    });
    html += '<div style="font-size:0.68rem; color:#94a3b8; margin-bottom:4px;">' + T.tapHint + '</div>';
  }

  if (low.length) {
    html += secTitle(T.lowTitle);
    low.slice(0, 6).forEach(function(p) { html += row(esc(p.name) + (p.category ? ' <small style="color:#94a3b8;">(' + esc(p.category) + ')</small>' : ''), T.left(formatNum(p.qty) + ' ' + esc(p.unit || qtyUnitStr))); });
    if (low.length > 6) html += '<div style="font-size:0.72rem; color:#64748b;">' + T.more(formatNum(low.length - 6)) + '</div>';
  }

  if (best.length) {
    html += secTitle(T.bestTitle);
    best.forEach(function(b) { html += row(esc(b.name), T.sold(formatNum(b.qty)) + ' · ' + money(b.amount)); });
  }

  if (slow.length) {
    html += secTitle(T.slowTitle);
    slow.forEach(function(p) { html += row(esc(p.name) + (p.category ? ' <small style="color:#94a3b8;">(' + esc(p.category) + ')</small>' : ''), formatNum(p.qty) + ' ' + esc(p.unit || qtyUnitStr) + ' · ' + money(Number(p.qty) * (Number(p.buyPrice) || 0))); });
    html += '<div style="font-size:0.68rem; color:#94a3b8; margin-bottom:4px;">' + T.slowNote + '</div>';
  }

  html += '<div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px; margin-top:12px; font-size:0.76rem; color:#475569; line-height:1.7;">' +
    '<b>' + T.shortcuts + '</b><br>• ' + T.sc1 + '<br>• ' + T.sc2 + '<br>• ' +
    T.counts(formatNum(allSales.length), formatNum(allPurch.length), formatNum(allExp.length)) + '</div>';
  html += '<div style="font-size:0.7rem; color:#94a3b8; margin-top:8px; line-height:1.6;">' + T.note + '</div>';

  aiBody.innerHTML = html;

  aiBody.querySelectorAll('[data-ai-period]').forEach(function(b) {
    b.onclick = function() { _aiSetPeriod(b.getAttribute('data-ai-period')); };
  });
  aiBody.querySelectorAll('[data-ledger-name]').forEach(function(el) {
    el.onclick = function() {
      const n = el.getAttribute('data-ledger-name'), t = el.getAttribute('data-ledger-type');
      try { if (typeof closeModal === 'function') closeModal('modal-ai'); } catch (e) {}
      if (typeof openLedgerModal === 'function') openLedgerModal(n, t);
    };
  });
}

(function() {
  const origOpenModalAi = window.openModal;
  if (typeof origOpenModalAi === 'function' && !origOpenModalAi._wrappedForAi) {
    const wrappedAi = function(modalId) {
      origOpenModalAi.apply(this, arguments);
      if (modalId === 'modal-ai') {
        renderAiAssistantContent();
      } else if (modalId === 'modal-help') {
        loadHelpContent();
      }
    };
    wrappedAi._wrappedForAi = true;
    window.openModal = wrappedAi;
  }
})();

document.addEventListener('click', function(e) {
  if (e.target.closest('[onclick*="modal-ai"]')) {
    setTimeout(renderAiAssistantContent, 40);
  } else if (e.target.closest('[onclick*="modal-help"]')) {
    setTimeout(loadHelpContent, 40);
  }
});
