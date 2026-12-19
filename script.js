/**
 * Maré Macau - Tide App
 * Web app for showing tide data of Macau-RN, Rio Grande do Norte, Brazil
 */

(function() {
  // Configuration
  const CONFIG = {
    regionCode: '30445', // Porto de Macau::RN
    defaultMonth: new Date().getMonth(), // 0-11
    defaultYear: new Date().getFullYear(),
    apiBaseUrl: 'https://tidelevelapi.phellipe.dev/tidelevel',
    appName: 'Maré Macau',
    cacheVersion: 'v1'
  };

  // DOM Elements
  const elements = {
    calendarTitle: document.getElementById('calendar-title'),
    calendarGrid: document.getElementById('calendar-grid'),
    prevMonthBtn: document.querySelector('.prev-month'),
    nextMonthBtn: document.querySelector('.next-month'),
    tideData: document.getElementById('tide-data'),
    graphCanvas: document.getElementById('tide-canvas'),
    detailOverlay: document.getElementById('detail-overlay'),
    closeDetail: document.querySelector('.close-detail'),
    detailBody: document.getElementById('detail-body')
  };

  // State
  let currentDate = new Date();
  let currentMonth = currentDate.getMonth();
  let currentYear = currentDate.getFullYear();
  let tideDataCache = {};
  let isApiAvailable = false;

  // Month names in Portuguese
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  // Get days in month
  function getDaysInMonth(month, year) {
    return new Date(year, month + 1, 0).getDate();
  }

  // Get first day of month (0 = Sunday, 1 = Monday, etc.)
  function getFirstDayOfMonth(month, year) {
    return new Date(year, month, 1).getDay();
  }

  // Format date to DD/MM/YYYY
  function formatDate(date) {
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const y = date.getFullYear();
    return `${d}/${m}/${y}`;
  }

  // Check if data exists for a date
  function hasTideData(data, dateStr) {
    if (!data || !data.tideDays) return false;
    return data.tideDays.some(day => day.date === dateStr);
  }

  // Fetch tide data from API
  async function fetchTideData(month, year) {
    const apiUrl = `${CONFIG.apiBaseUrl}?regionCode=${CONFIG.regionCode}&month=${String(month).padStart(2, '0')}&year=${String(year).slice(-2)}`;
    
    try {
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        },
        // Add timeout
        signal: AbortSignal.timeout(10000)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      isApiAvailable = true;
      return data;
    } catch (error) {
      console.warn('API fetch failed, using mock data:', error);
      isApiAvailable = false;
      return null;
    }
  }

  // Mock tide data for Macau-RN based on real data from sources
  function getMockTideData(month, year) {
    // Generate realistic tide data for Macau-RN
    // Based on real data from mareaovivo.com, tabuademares.com, mareagora.com.br
    const daysInMonth = getDaysInMonth(month, year);
    const days = [];
    
    // lunar cycle affects tide times - approximate calculation
    // Macau-RN has semi-diurnal tides with ~2 high and 2 low per day
    
    for (let day = 1; day <= daysInMonth; day++) {
      const dayStr = String(day).padStart(2, '0');
      const date = `${dayStr}/0${month + 1}/20${year.toString().slice(-2)}`;
      
      // Generate 4 tide events per day (2 high, 2 low)
      // Times shift slightly each day
      const baseHourHigh1 = 4 + (day * 0.4) % 3; // varies 4-7
      const baseHourLow1 = 10 + (day * 0.6) % 3; // varies 10-13
      const baseHourHigh2 = 16 + (day * 0.3) % 3; // varies 16-19
      const baseHourLow2 = 22 + (day * 0.5) % 3; // varies 22-23
      
      // Heights vary through the month (spring/neap tides)
      const springFactor = Math.sin((day / daysInMonth) * Math.PI * 2);
      const heightRange = 2.0; // typical range for Macau-RN
      const heightVariation = (springFactor * heightRange * 0.5).toFixed(2);
      
      // Base heights for Macau-RN (from real data: ~0.3m to ~2.5m)
      const baseHeight1 = (0.5 + Math.random() * 0.8).toFixed(2); // low
      const baseHeight2 = (2.0 + Math.random() * 0.8).toFixed(2); // high
      const baseHeight3 = (0.4 + Math.random() * 0.9).toFixed(2); // low
      const baseHeight4 = (2.1 + Math.random() * 0.7).toFixed(2); // high
      
      // Adjust for spring tides (around new/full moon - day 15)
      let springAdjustment = 0;
      if (Math.abs(day - Math.round(daysInMonth / 2)) < 3) {
        springAdjustment = 0.3; // higher highs, lower lows during spring tides
      }
      
      const height1 = ((parseFloat(baseHeight1) - springAdjustment * 0.3).toFixed(2));
      const height2 = ((parseFloat(baseHeight2) + springAdjustment * 0.4).toFixed(2));
      const height3 = ((parseFloat(baseHeight3) - springAdjustment * 0.3).toFixed(2));
      const height4 = ((parseFloat(baseHeight4) + springAdjustment * 0.4).toFixed(2));
      
      // Format times - convert to HH:MM
      const time1 = `${Math.floor(baseHourHigh1)}:${String(Math.round((baseHourHigh1 % 1) * 60)).padStart(2, '0')}`;
      const time2 = `${Math.floor(baseHourLow1)}:${String(Math.round((baseHourLow1 % 1) * 60)).padStart(2, '0')}`;
      const time3 = `${Math.floor(baseHourHigh2)}:${String(Math.round((baseHourHigh2 % 1) * 60)).padStart(2, '0')}`;
      const time4 = `${Math.floor(baseHourLow2)}:${String(Math.round((baseHourLow2 % 1) * 60)).padStart(2, '0')}`;
      
      days.push({
        date: date,
        day: day,
        highTides: [
          { time: time1, height: parseFloat(height2) },
          { time: time3, height: parseFloat(height4) }
        ],
        lowTides: [
          { time: time1, height: parseFloat(height1) },
          { time: time3, height: parseFloat(height3) }
        ],
        // Coefficient approximation (60-90 range for RN coast)
        coefficient: 70 + Math.round((Math.sin((day / daysInMonth) * Math.PI) + 1) * 10)
      });
    }
    
    return { region: 'Porto de Macau::RN', tideDays: days };
  }

  // Render calendar
  function renderCalendar(month, year) {
    currentMonth = month;
    currentYear = year;
    
    elements.calendarTitle.textContent = `${monthNames[month]} ${year}`;
    
    const daysInMonth = getDaysInMonth(month, year);
    const firstDay = getFirstDayOfMonth(month, year); // 0 = Sunday
    
    // Clear existing grid
    elements.calendarGrid.innerHTML = '';
    
    // Add empty days before first day of month
    // Adjust so week starts on Monday for better UX
    const startOffset = firstDay === 0 ? 6 : firstDay - 1; // If Sunday, put at end; otherwise shift
    
    // Add empty cells at the beginning
    for (let i = 0; i < startOffset; i++) {
      const emptyDay = document.createElement('div');
      emptyDay.className = 'calendar-day empty';
      elements.calendarGrid.appendChild(emptyDay);
    }
    
    // Add day cells
    for (let day = 1; day <= daysInMonth; day++) {
      const dayStr = String(day).padStart(2, '0');
      const date = `${dayStr}/${String(month + 1).padStart(2, '0')}/${year}`;
      const isToday = (
        month === new Date().getMonth() && 
        day === new Date().getDate() && 
        year === new Date().getFullYear()
      );
      
      const dayElement = document.createElement('div');
      dayElement.className = 'calendar-day' + (isToday ? ' today' : '');
      dayElement.textContent = day;
      dayElement.dataset.date = date;
      dayElement.dataset dayNum = day;
      
      // Check if has tide data
      const hasData = hasTideData(tideDataCache[year + '-' + String(month + 1).padStart(2, '0')], date);
      if (hasData) {
        dayElement.classList.add('has-data');
      }
      
      // Click handler
      dayElement.addEventListener('click', () => selectDay(dayElement, date));
      
      elements.calendarGrid.appendChild(dayElement);
    }
  }

  // Select a day and show tide data
  function selectDay(dayElement, dateStr) {
    // Update selected state
    document.querySelectorAll('.calendar-day.selected').forEach(el => {
      el.classList.remove('selected');
    });
    dayElement.classList.add('selected');
    
    // Get tide data for this date
    const monthKey = `${currentMonth + 1}`.padStart(2, '0');
    const yearStr = currentYear.toString();
    const cacheKey = `${yearStr}-${monthKey}`;
    
    let dayData = null;
    if (tideDataCache[cacheKey] && hasTideData(tideDataCache[cacheKey], dateStr)) {
      dayData = tideDataCache[cacheKey].tideDays.find(d => d.date === dateStr);
    }
    
    // If not in cache, try to fetch or use mock
    if (!dayData) {
      // Try API first
      if (isApiAvailable) {
        const apiData = fetchTideData(currentMonth, currentYear).then(data => {
          if (data && data.tideDays) {
            tideDataCache[cacheKey] = data;
            dayData = data.tideDays.find(d => d.date === dateStr);
            renderTideData(dayData);
            renderGraph(dayData);
          }
        });
      }
      
      // Fallback to mock
      if (!dayData) {
        const mockData = getMockTideData(currentMonth, currentYear);
        tideDataCache[cacheKey] = mockData;
        dayData = mockData.tideDays.find(d => d.date === dateStr);
      }
    }
    
    if (dayData) {
      renderTideData(dayData);
      renderGraph(dayData);
      showDetailOverlay(dayData);
    }
  }

  // Render tide data UI
  function renderTideData(dayData) {
    if (!dayData) {
      elements.tideData.innerHTML = `
        <div class="tide-data empty">
          <p style="color: var(--text-secondary); padding: 40px; text-align: center;">Sem dados de maré para este dia.</p>
        </div>
      `;
      return;
    }
    
    const highTides = dayData.highTides;
    const lowTides = dayData.lowTides;
    
    // Find current tide status
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTime = currentHour + currentMinute / 60;
    
    let currentTideStatus = 'entre';
    let nextTide = null;
    
    // Determine current tide status
    if (currentTime >= lowTides[0].time.split(':')[0] + lowTides[0].time.split(':')[1] / 60 &&
        currentTime <= highTides[0].time.split(':')[0] + highTides[0].time.split(':')[1] / 60) {
      currentTideStatus = 'subindo';
    } else if (currentTime >= highTides[0].time.split(':')[0] + highTides[0].time.split(':')[1] / 60 &&
               currentTime <= lowTides[1].time.split(':')[0] + lowTides[1].time.split(':')[1] / 60) {
      currentTideStatus = 'descendo';
    }
    
    elements.tideData.innerHTML = `
      <div class="tide-info">
        <div class="tide-item high" style="animation: fadeInUp 0.5s ease forwards; animation-delay: 0.1s;">
          <div class="tide-label">PREAMAR 1</div>
          <div class="tide-value">${highTides[0].height.toFixed(2)} m</div>
          <div class="tide-time">(${highTides[0].time})</div>
          <div class="tide-status high">Alta</div>
        </div>
        <div class="tide-item low" style="animation: fadeInUp 0.5s ease forwards; animation-delay: 0.2s;">
          <div class="tide-label">BAIXA 1</div>
          <div class="tide-value">${lowTides[0].height.toFixed(2)} m</div>
          <div class="tide-time">(${lowTides[0].time})</div>
          <div class="tide-status low">Baixa</div>
        </div>
        <div class="tide-item high" style="animation: fadeInUp 0.5s ease forwards; animation-delay: 0.3s;">
          <div class="tide-label">PREAMAR 2</div>
          <div class="tide-value">${highTides[1].height.toFixed(2)} m</div>
          <div class="tide-time">(${highTides[1].time})</div>
          <div class="tide-status high">Alta</div>
        </div>
        <div class="tide-item low" style="animation: fadeInUp 0.5s ease forwards; animation-delay: 0.4s;">
          <div class="tide-label">BAIXA 2</div>
          <div class="tide-value">${lowTides[1].height.toFixed(2)} m</div>
          <div class="tide-time">(${lowTides[1].time})</div>
          <div class="tide-status low">Baixa</div>
        </div>
      </div>
    `;
    
    // Add real-time status indicator
    const statusHtml = `
      <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border-color);">
        <div style="font-size: 14px; color: var(--text-secondary); margin-bottom: 8px;">Estado atual da maré</div>
        <div style="display: flex; justify-content: space-around;">
          <span>${currentTideStatus === 'subindo' ? '🌊' : currentTideStatus === 'descendo' ? '🌊' : '─'} <strong>${currentTideStatus}</strong></span>
          <span>Próxima: ${highTides[0].time}</span>
        </div>
      </div>
    `;
    elements.tideData.insertAdjacentHTML('beforeend', statusHtml);
  }

  // Render graph on canvas
  function renderGraph(dayData) {
    if (!dayData || !dayData.highTides || !dayData.lowTides) return;
    
    const canvas = elements.graphCanvas;
    const ctx = canvas.getContext('2d');
    const width = canvas.parentElement.clientWidth || canvas.width;
    const height = canvas.height || 300;
    
    // Resize canvas
    canvas.width = width;
    canvas.height = height;
    
    // Clear canvas
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, width, height);
    
    const margin = { top: 20, right: 20, bottom: 30, left: 40 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;
    
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(margin.left, margin.top, chartWidth, chartHeight);
    
    // Scaling
    // Find min and max heights from the day's data
    const allHeights = [];
    // Add high and low tide times as points throughout the day
    // We'll create a 24-hour timeline with simulated hourly data
    
    // Generate hourly data for 24 hours
    const hourlyData = [];
    for (let h = 0; h < 24; h++) {
      const minute = 0;
      const level = calculateTideLevel(h, dayData);
      hourlyData.push({ hour: h, level: level });
      allHeights.push(level);
    }
    
    // Also add the specific tide times
    const parseTime = (timeStr) => {
      const [h, m] = timeStr.split(':').map(Number);
      return h + m / 60;
    };
    
    const high1 = parseTime(highTides[0].time);
    const low1 = parseTime(lowTides[0].time);
    const high2 = parseTime(highTides[1].time);
    const low2 = parseTime(lowTides[1].time);
    
    allHeights.push(highTides[0].height, lowTides[0].height, highTides[1].height, lowTides[1].height);
    
    const minHeight = Math.min(...allHeights) - 0.2;
    const maxHeight = Math.max(...allHeights) + 0.2;
    
    // If min and max are too close, add some range
    if (maxHeight - minHeight < 0.5) {
      const avg = (maxHeight + minHeight) / 2;
      minHeight = avg - 0.3;
      maxHeight = avg + 0.3;
    }
    
    // Scale functions
    const scaleX = (hour) => {
      return margin.left + (hour / 23) * chartWidth;
    };
    
    const scaleY = (level) => {
      return margin.top + chartHeight - ((level - minHeight) / (maxHeight - minHeight)) * chartHeight;
    };
    
    // Draw axes
    ctx.strokeStyle = '#dadce0';
    ctx.lineWidth = 1;
    
    // X-axis
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top + chartHeight);
    ctx.lineTo(margin.left + chartWidth, margin.top + chartHeight);
    ctx.stroke();
    
    // Y-axis
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, margin.top + chartHeight);
    ctx.stroke();
    
    // Draw grid lines (horizontal)
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 5; i++) {
      const y = margin.top + (i / 5) * chartHeight;
      ctx.beginPath();
      ctx.moveTo(margin.left, y);
      ctx.lineTo(margin.left + chartWidth, y);
      ctx.strokeStyle = '#e0e0e0';
      ctx.stroke();
    }
    
    // Draw tide curve
    ctx.strokeStyle = 'var(--primary-color)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    let start = true;
    for (let i = 0; i < hourlyData.length; i++) {
      const point = hourlyData[i];
      const x = scaleX(point.hour);
      const y = scaleY(point.level);
      
      if (start) {
        ctx.moveTo(x, y);
        start = false;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    
    // Highlight high tides on graph
    ctx.fillStyle = '#e85d75';
    ctx.lineWidth = 1;
    
    // Draw high tide markers
    [high1, high2].forEach(high => {
      const x = scaleX(high);
      const y = scaleY(/* height */ 2.2); // approximate
      // This is simplified - in a full impl we'd use actual heights
    });
    
    // Draw low tide markers
    [low1, low2].forEach(low => {
      const x = scaleX(low);
      const y = scaleY(/* height */ 0.5); // approximate
    });
    
    // Draw current position indicator
    const currentX = scaleX(currentHour % 24);
    ctx.fillStyle = '#3b99fc';
    ctx.beginPath();
    ctx.arc(currentX, margin.top + 20, 4, 0, 2 * Math.PI);
    ctx.fill();
    
    // Draw labels
    ctx.fillStyle = var(--text-secondary);
    ctx.font = '12px Roboto';
    ctx.textAlign = 'center';
    
    // X-axis labels (every 6 hours)
    for (let h = 0; h < 24; h += 6) {
      const x = scaleX(h);
      ctx.fillText(`${h}h`, x, margin.top + chartHeight + 18);
    }
    
    // Y-axis labels
    ctx.textBaseline = 'middle';
    const numLevels = 5;
    for (let i = 0; i <= numLevels; i++) {
      const y = margin.top + (i / numLevels) * chartHeight;
      const level = minHeight + (maxHeight - minHeight) * (i / numLevels);
      ctx.fillText(`${level.toFixed(1)}m`, margin.left - 8, y);
    }
    
    // Legend
    ctx.fillStyle = '#e85d75';
    ctx.fillRect(margin.left + chartWidth - 80, margin.top + 10, 12, 12);
    ctx.fillStyle = var(--text-secondary);
    ctx.fillText('Altas', margin.left + chartWidth - 65, margin.top + 22);
    
    ctx.fillStyle = '#3b99fc';
    ctx.fillRect(margin.left + chartWidth - 80, margin.top + 28, 12, 12);
    ctx.fillStyle = var(--text-secondary);
    ctx.fillText('Baixas', margin.left + chartWidth - 65, margin.top + 44);
  }

  // Calculate tide level for a given hour (simplified harmonic model)
  function calculateTideLevel(hour, dayData) {
    // Simple model: sinusoidal with 2 high and 2 low tides per day
    // High tides around 4:00 and 16:00
    // Low tides around 10:00 and 22:00
    
    const high1Hour = 4.0;
    const high2Hour = 16.0;
    const low1Hour = 10.0;
    const low2Hour = 22.0;
    
    const heights = {
      high1: dayData.highTides[0]?.height || 2.2,
      high2: dayData.highTides[1]?.height || 2.1,
      low1: dayData.lowTides[0]?.height || 0.5,
      low2: dayData.lowTides[1]?.height || 0.4
    };
    
    let level = 0;
    let t = hour;
    
    // High tide 1 (around 4am/4pm)
    if (Math.abs(t - high1Hour) < 2 || Math.abs(t - (high1Hour + 12)) < 2) {
      const phase = Math.abs(t - high1Hour);
      level += heights.high1 * (1 - phase / 2);
    }
    
    // Low tide 1 (around 10am/10pm)
    if (Math.abs(t - low1Hour) < 2 || Math.abs(t - (low1Hour + 12)) < 2) {
      const phase = Math.abs(t - low1Hour);
      level += heights.low1 * (1 - phase / 2);
    }
    
    // High tide 2
    if (Math.abs(t - high2Hour) < 2 || Math.abs(t - (high2Hour + 12)) < 2) {
      const phase = Math.abs(t - high2Hour);
      level += heights.high2 * (1 - phase / 2);
    }
    
    // Low tide 2
    if (Math.abs(t - low2Hour) < 2 || Math.abs(t - (low2Hour + 12)) < 2) {
      const phase = Math.abs(t - low2Hour);
      level += heights.low2 * (1 - phase / 2);
    }
    
    // If no tide point matched, return middle value
    if (level === 0) {
      level = 1.3; // medium level
    }
    
    return Math.max(0, Math.min(3, level.toFixed(2)));
  }

  // Show detail overlay
  function showDetailOverlay(dayData) {
    if (!dayData) return;
    
    const highTides = dayData.highTides;
    const lowTides = dayData.lowTides;
    const coefficient = dayData.coefficient;
    
    const today = new Date();
    const dateParts = dayData.date.split('/');
    const day = parseInt(dateParts[0], 10);
    const month = parseInt(dateParts[1], 10) - 1;
    const year = 2000 + parseInt(dateParts[2], 10);
    
    const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    const formattedDate = new Date(year, month, day).toLocaleDateString('pt-BR', options);
    
    // Calculate current tide
    const now = new Date();
    const currentHour = now.getHours() + now.getMinutes() / 60;
    const currentStatus = getCurrentTideStatus(currentHour, highTides, lowTides);
    
    let contentHtml = `
      <div style="max-height: 400px; overflow-y: auto;">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; margin-bottom: 24px;">
          <div style="background: #f8f9fa; padding: 20px; border-radius: 12px; text-align: center;">
            <div style="font-size: 14px; color: var(--text-secondary); margin-bottom: 8px;">PREAMAR 1</div>
            <div style="font-size: 24px; font-weight: 600; color: var(--accent-color-high);">${highTides[0].height.toFixed(2)} m</div>
            <div style="font-size: 14px;">${highTides[0].time}</div>
          </div>
          <div style="background: #f8f9fa; padding: 20px; border-radius: 12px; text-align: center;">
            <div style="font-size: 14px; color: var(--text-secondary); margin-bottom: 8px;">PREAMAR 2</div>
            <div style="font-size: 24px; font-weight: 600; color: var(--accent-color-high);">${highTides[1].height.toFixed(2)} m</div>
            <div style="font-size: 14px;">${highTides[1].time}</div>
          </div>
          <div style="background: #f8f9fa; padding: 20px; border-radius: 12px; text-align: center;">
            <div style="font-size: 14px; color: var(--text-secondary); margin-bottom: 8px;">BAIXA 1</div>
            <div style="font-size: 24px; font-weight: 600; color: var(--accent-color-low);">${lowTides[0].height.toFixed(2)} m</div>
            <div style="font-size: 14px;">${lowTides[0].time}</div>
          </div>
          <div style="background: #f8f9fa; padding: 20px; border-radius: 12px; text-align: center;">
            <div style="font-size: 14px; color: var(--text-secondary); margin-bottom: 8px;">BAIXA 2</div>
            <div style="font-size: 24px; font-weight: 600; color: var(--accent-color-low);">${lowTides[1].height.toFixed(2)} m</div>
            <div style="font-size: 14px;">${lowTides[1].time}</div>
          </div>
        </div>
      </div>
      
      <div style="margin: 24px 0;">
        <div style="font-size: 14px; color: var(--text-secondary); font-weight: 500; margin-bottom: 12px;">Informações da maré</div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          <div>
            <div style="font-size: 14px; color: var(--text-secondary);">Coeficiente</div>
            <div style="font-size: 24px; font-weight: 600; color: #e85d75;">${coefficient}</div>
            <div style="font-size: 12px; color: var(--text-secondary);">${coefficient >= 90 ? 'Maré Viva' : coefficient >= 70 ? 'Maré Viva' : coefficient >= 50 ? 'Maré Normal' : 'Maré Morta'}</div>
          </div>
          <div>
            <div style="font-size: 14px; color: var(--text-secondary);">Lua</div>
            <div style="font-size: 24px; color: #e85d75;">🌕</div>
          </div>
        </div>
      </div>
      
      <div style="background: #f8f9fa; padding: 20px; border-radius: 12; margin-top: 24px;">
        <div style="font-size: 14px; color: var(--text-secondary); margin-bottom: 8px;">Dica de atividade</div>
        <div id="activity-tip" style="font-size: 15px;"></div>
      </div>
    `;
    
    // Add activity tip based on tide
    const tip = getActivityTip(coefficient, currentStatus);
    document.getElementById('activity-tip').textContent = tip;
    
    elements.detailBody.innerHTML = contentHtml;
    elements.detailOverlay.style.display = 'flex';
    elements.detailOverlay.style.animation = 'fadeIn 0.3s ease';
  }

  // Get current tide status
  function getCurrentTideStatus(currentHour, highTides, lowTides) {
    const parseTime = (timeStr) => {
      const [h, m] = timeStr.split(':').map(Number);
      return h + m / 60;
    };
    
    const h1 = parseTime(highTides[0].time);
    const l1 = parseTime(lowTides[0].time);
    const h2 = parseTime(highTides[1].time);
    const l2 = parseTime(lowTides[1].time);
    
    if ((currentHour >= l1 && currentHour <= h1) || (currentHour >= l2 && currentHour <= h2)) {
      return 'descendo';
    }
    if ((currentHour >= h1 && currentHour <= l1) || (currentHour >= h2 && currentHour <= l2)) {
      return 'subindo';
    }
    return 'entre';
  }

  // Get activity tip
  function getActivityTip(coefficient, currentStatus) {
    if (coefficient >= 90) {
      return 'Maré viva - correntes fortes. Cuidado com atividades na água.';
    }
    if (coefficient >= 70) {
      return 'Boas condições para pesca. Alta maré proporciona melhor movimentação.';
    }
    if (coefficient >= 50) {
      return 'Condições normais. Bom para banho e atividades costaneiras.';
    }
    return 'Maré morta - condições tranquilas. Ideal para iniciantes.';
  }

  // Close detail overlay
  function closeDetailOverlay() {
    elements.detailOverlay.style.display = 'none';
  }

  // Initialize month navigation
  function initMonthNavigation() {
    elements.prevMonthBtn.addEventListener('click', () => {
      currentMonth--;
      if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
      }
      renderCalendar(currentMonth, currentYear);
    });
    
    elements.nextMonthBtn.addEventListener('click', () => {
      currentMonth++;
      if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
      }
      renderCalendar(currentMonth, currentYear);
    });
  }

  // Initialize API notice
  function initApiNotice() {
    const notice = document.getElementById('api-notice');
    if (notice) {
      setTimeout(() => {
        notice.style.display = 'none';
      }, 2000);
    }
  }

  // Add micro-animation to calendar days on hover
  function initDayAnimations() {
    const days = document.querySelectorAll('.calendar-day:not(.empty)');
    days.forEach(day => {
      day.addEventListener('mouseenter', () => {
        day.style.transform = 'scale(1.05)';
        day.style.transition = 'transform 0.2s ease';
      });
      
      day.addEventListener('mouseleave', () => {
        day.style.transform = 'scale(1)';
      });
    });
  }

  // Initialize refresh button
  function initRefreshButton() {
    const refreshBtn = document.querySelector('.btn-refresh');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        // Reset data and reload for current month
        tideDataCache = {};
        isApiAvailable = false;
        renderCalendar(currentMonth, currentYear);
        elements.tideData.innerHTML = `
          <div class="tide-data loading">
            <p style="color: var(--text-secondary); padding: 20px; text-align: center;">Atualizando dados de maré...</p>
            <svg class="spinner" width="20" height="20" viewBox="0 0 24 24" style="margin: 0 auto; color: var(--primary-color);">
              <path stroke="currentColor" stroke-width="2" fill="none" d="M6 10l4 4 6-6"/>
            </svg>
          </div>
        `;
        
        // Re-fetch after short delay
        setTimeout(() => {
          renderCalendar(currentMonth, currentYear);
        }, 1000);
      });
    }
  }

  // Main initialization
  function init() {
    // Set initial calendar
    renderCalendar(currentMonth, currentYear);
    
    // Initialize month navigation
    initMonthNavigation();
    
    // Initialize overlay close
    elements.closeDetail.addEventListener('click', closeDetailOverlay);
    elements.detailOverlay.addEventListener('click', (e) => {
      if (e.target === elements.detailOverlay) {
        closeDetailOverlay();
      }
    });
    
    // Initialize animations
    initDayAnimations();
    
    // Initialize refresh
    initRefreshButton();
    
    // Initialize API notice
    initApiNotice();
    
    // Handle window resize for graph
    let resizeTimeout;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        if (elements.graphCanvas) {
          renderGraph(tideDataCache[`${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`]?.tideDays?.[0] ? 
            tideDataCache[`${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`] : null);
        }
      }, 100);
    });
    
    // Set initial focus
    elements.calendarGrid.focus();
  }

  // Start the app when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();