/* Sample data. Deterministic, relative to today, internally consistent (IDs link everything). */
window.FZ = window.FZ || {};
(function (FZ) {
  const u = FZ.u;
  const IMG = (id, w = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

  function build() {
    const T = u.today(); const rnd = u.rng(20260);
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const col = {};

    /* ---- Plans ---- */
    col.plans = [
      { id: 'PLN-001', name: 'Basic Plan', type: 'Monthly', duration: 30, price: 6000, regFee: 1500, discount: 0, description: 'A strong start to your fitness journey.', features: ['Gym access', 'General workout equipment', 'Basic fitness assessment'], status: 'Active', popular: false },
      { id: 'PLN-002', name: 'Standard Plan', type: 'Quarterly', duration: 90, price: 16000, regFee: 1000, discount: 0, description: 'More coaching and more ways to move.', features: ['Gym access', 'Personal fitness assessment', 'Group classes', 'Locker facility'], status: 'Active', popular: false },
      { id: 'PLN-003', name: 'Premium Plan', type: 'Six-Month', duration: 180, price: 30000, regFee: 0, discount: 0, description: 'The complete FitZone experience.', features: ['Full gym access', 'Personal trainer sessions', 'All group classes', 'Nutrition consultation', 'Priority facilities'], status: 'Active', popular: true },
      { id: 'PLN-004', name: 'Elite Annual', type: 'Annual', duration: 365, price: 54000, regFee: 0, discount: 4000, description: 'Best value for members who are in it for the long run.', features: ['Everything in Premium', 'Guest passes (4 per year)', 'Quarterly body composition scan', 'Free FitZone apparel'], status: 'Active', popular: false },
      { id: 'PLN-005', name: 'Student Flex', type: 'Custom', duration: 60, price: 8500, regFee: 500, discount: 0, description: 'Two months of off-peak access for students.', features: ['Off-peak gym access', 'Group classes'], status: 'Inactive', popular: false },
    ];
    const plan = (i) => col.plans[i - 1];

    /* ---- Trainers ---- */
    const soc = (n) => ({ instagram: 'https://instagram.com/', facebook: 'https://facebook.com/', twitter: '' , handle: n });
    col.trainers = [
      { id: 'TR-001', name: 'Hamza Malik', image: IMG('photo-1567013127542-490d757e51fc', 700), phone: '0300-1112233', email: 'hamza@fitzone.com', specialization: 'Strength & Conditioning', experience: 8, joinDate: u.addDays(T, -1500), salary: 32000, status: 'Active', bio: 'Former national-level powerlifter who builds strength with smart, sustainable programming.', social: soc('hamza') },
      { id: 'TR-002', name: 'Ayesha Khan', image: IMG('photo-1594381898411-846e7d193883', 700), phone: '0301-2223344', email: 'ayesha@fitzone.com', specialization: 'Yoga & Mobility', experience: 6, joinDate: u.addDays(T, -1100), salary: 24000, status: 'Active', bio: 'Certified yoga instructor focused on mobility, balance and recovery for every body.', social: soc('ayesha') },
      { id: 'TR-003', name: 'Usman Raza', image: IMG('photo-1571019613454-1cb2f99b2d8b', 700), phone: '0302-3334455', email: 'usman@fitzone.com', specialization: 'HIIT & CrossFit', experience: 5, joinDate: u.addDays(T, -800), salary: 27000, status: 'Active', bio: 'CrossFit Level 2 coach running high-energy sessions that challenge every fitness level.', social: soc('usman') },
      { id: 'TR-004', name: 'Fatima Zahra', image: '', phone: '0303-4445566', email: 'fatima@fitzone.com', specialization: 'Zumba & Dance Cardio', experience: 4, joinDate: u.addDays(T, -520), salary: 22000, status: 'Active', bio: 'Licensed Zumba instructor who turns cardio into the best hour of your day.', social: soc('fatima') },
      { id: 'TR-005', name: 'Danish Qureshi', image: '', phone: '0304-5556677', email: 'danish@fitzone.com', specialization: 'Bodybuilding & Nutrition', experience: 10, joinDate: u.addDays(T, -2100), salary: 34000, status: 'Active', bio: 'Ten years of coaching physique athletes, with a nutrition-first approach to results.', social: soc('danish') },
    ];

    /* ---- Employees ---- */
    col.employees = [
      { id: 'EMP-001', name: 'Kamran Butt', designation: 'Gym Manager', phone: '0305-6667788', email: 'kamran@fitzone.com', joinDate: u.addDays(T, -1400), salary: 38000, status: 'Active' },
      { id: 'EMP-002', name: 'Nimra Sheikh', designation: 'Receptionist', phone: '0306-7778899', email: 'nimra@fitzone.com', joinDate: u.addDays(T, -600), salary: 22000, status: 'Active' },
      { id: 'EMP-003', name: 'Rashid Ali', designation: 'Maintenance Technician', phone: '0307-8889900', email: 'rashid@fitzone.com', joinDate: u.addDays(T, -900), salary: 20000, status: 'Active' },
      { id: 'EMP-004', name: 'Saima Bibi', designation: 'Housekeeping', phone: '0308-9990011', email: '', joinDate: u.addDays(T, -300), salary: 16000, status: 'Active' },
    ];

    /* ---- Classes ---- */
    const cl = (n, name, category, tr, st, en, days, cap, level, desc) => ({ id: 'CLS-' + String(n).padStart(3, '0'), name, category, trainerId: tr, startTime: st, endTime: en, days, capacity: cap, level, description: desc, status: 'Active', enrolled: [] });
    col.classes = [
      cl(1, 'Foundations of Strength', 'Strength Training', 'TR-001', '07:00', '08:00', ['Mon', 'Wed', 'Fri'], 14, 'Beginner', 'Learn the big compound lifts with coached technique and progressive loading.'),
      cl(2, 'Morning Vinyasa', 'Yoga', 'TR-002', '08:30', '09:30', ['Tue', 'Thu', 'Sat'], 16, 'Beginner', 'A flowing sequence that builds mobility, balance and calm before your day starts.'),
      cl(3, 'HIIT Burn', 'Cardio Training', 'TR-003', '18:00', '19:00', ['Mon', 'Tue', 'Thu', 'Fri'], 20, 'Advanced', 'Intervals that push your engine. Scalable, loud and over before you know it.'),
      cl(4, 'Zumba Party', 'Zumba', 'TR-004', '19:30', '20:15', ['Tue', 'Thu', 'Sat'], 22, 'All Levels', 'Latin-inspired dance cardio. No experience or rhythm required.'),
      cl(5, 'CrossFit WOD', 'CrossFit', 'TR-003', '17:00', '18:00', ['Mon', 'Wed', 'Fri', 'Sat'], 12, 'Intermediate', 'Workout of the day: functional movements at high intensity, coached throughout.'),
      cl(6, 'Mass Builder', 'Bodybuilding', 'TR-005', '19:00', '20:30', ['Mon', 'Wed', 'Fri'], 10, 'Intermediate', 'Hypertrophy-focused split training with form checks and nutrition tips.'),
      cl(7, 'Power Hour', 'Strength Training', 'TR-001', '20:00', '21:00', ['Tue', 'Thu'], 12, 'Advanced', 'Heavy barbell work for lifters chasing new personal records.'),
      cl(8, 'Evening Yoga Flow', 'Yoga', 'TR-002', '18:30', '19:30', ['Mon', 'Wed'], 16, 'All Levels', 'Slow down and stretch out after work.'),
      cl(9, 'Cardio Kickstart', 'Cardio Training', 'TR-004', '06:30', '07:15', ['Mon', 'Wed', 'Fri', 'Sat'], 18, 'Beginner', 'A gentle morning cardio session to build stamina.'),
      cl(10, 'One-to-One Coaching', 'Personal Training', 'TR-005', '10:00', '11:00', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], 4, 'All Levels', 'Private sessions tailored to your goals. Booking required.'),
    ];

    /* ---- Members, subscriptions, payments ---- */
    const male = ['Ali', 'Ahmed', 'Bilal', 'Hassan', 'Usman', 'Faisal', 'Kashif', 'Talha', 'Zeeshan', 'Owais', 'Adeel', 'Haris', 'Shahzaib', 'Waqas', 'Imran', 'Junaid', 'Saad', 'Hamid', 'Danyal', 'Rehan', 'Taimoor', 'Salman'];
    const female = ['Sara', 'Mariam', 'Zara', 'Hira', 'Noor', 'Amna', 'Rabia', 'Iqra', 'Mehwish', 'Sana', 'Laiba', 'Maryam', 'Ayesha', 'Komal', 'Anum', 'Sidra', 'Nida', 'Areeba', 'Mahnoor', 'Hafsa'];
    const last = ['Raza', 'Khan', 'Shah', 'Malik', 'Butt', 'Mirza', 'Chaudhry', 'Siddiqui', 'Qureshi', 'Javed', 'Iqbal', 'Anwar', 'Saleem', 'Rauf', 'Zafar', 'Haider', 'Nawaz', 'Yousaf', 'Ahmad', 'Sheikh'];
    const areas = ['Gulberg III, Lahore', 'DHA Phase 5, Lahore', 'Johar Town, Lahore', 'Model Town, Lahore', 'Bahria Town, Lahore', 'Garden Town, Lahore', 'Wapda Town, Lahore', 'Cantt, Lahore', 'Faisal Town, Lahore'];
    const goals = ['Build muscle', 'Lose weight', 'Improve stamina', 'General fitness', 'Strength gains', 'Flexibility and mobility', 'Stay active after work'];
    const methods = ['Cash', 'Cash', 'Cash', 'Bank Transfer', 'Card', 'Bank Transfer'];
    const hand = [ // name, gender, plan, startAgo, pay, priors, status
      ['Ali Raza', 'M', 2, 12, 'full', 2], ['Sara Ahmed', 'F', 3, 165, 'partial', 0], ['Bilal Shah', 'M', 1, 45, 'none', 1], ['Mariam Noor', 'F', 1, 4, 'full', 3],
      ['Hassan Ali', 'M', 4, 100, 'full', 0], ['Zara Malik', 'F', 2, 80, 'full', 1], ['Usman Tariq', 'M', 1, 28, 'full', 4], ['Hira Imtiaz', 'F', 1, 25, 'partial', 2],
      ['Faisal Mahmood', 'M', 3, 30, 'full', 0], ['Noor Fatima', 'F', 2, 55, 'split', 0], ['Shahid Nawaz', 'M', 1, 10, 'full', 5], ['Amna Butt', 'F', 4, 200, 'full', 0],
      ['Kashif Javed', 'M', 2, 100, 'full', 1], ['Rabia Saleem', 'F', 1, 17, 'full', 2], ['Talha Mirza', 'M', 3, 120, 'partial', 0], ['Iqra Anwar', 'F', 1, 3, 'full', 0],
      ['Zeeshan Haider', 'M', 2, 40, 'full', 2, 'Suspended'], ['Mehwish Rauf', 'F', 1, 60, 'none', 0, 'Cancelled'], ['Adeel Rehman', 'M', 4, 20, 'split', 0], ['Laiba Chaudhry', 'F', 1, 8, 'full', 6],
      ['Haris Siddiqui', 'M', 3, 150, 'full', 0], ['Maryam Zafar', 'F', 2, 60, 'full', 2],
    ];
    const specs = hand.map((h) => ({ name: h[0], g: h[1], plan: h[2], startAgo: h[3], pay: h[4], priors: h[5], status: h[6] || 'Active' }));
    for (let i = 0; i < 82; i++) {
      const g = rnd() < 0.55 ? 'M' : 'F'; const first = pick(g === 'M' ? male : female); const ln = pick(last);
      const r = rnd(); const pi = r < 0.4 ? 1 : r < 0.7 ? 2 : r < 0.9 ? 3 : 4; const dur = plan(pi).duration;
      const startAgo = Math.floor(rnd() * dur * 1.1); const maxPriors = Math.max(0, Math.floor((195 - startAgo) / dur));
      const p = rnd();
      specs.push({ name: `${first} ${ln}`, g, plan: pi, startAgo, pay: p < 0.8 ? 'full' : p < 0.9 ? 'partial' : p < 0.95 ? 'split' : 'none', priors: Math.min(Math.floor(rnd() * 4), maxPriors), status: i === 10 || i === 31 ? 'Suspended' : 'Active' });
    }
    // 3 online applications still waiting for approval (start in the future/today)
    [['Owais Qadir', 'M', 1], ['Sana Yousaf', 'F', 2], ['Mahnoor Tariq', 'F', 3]].forEach((x, i) => specs.push({ name: x[0], g: x[1], plan: x[2], startAgo: -i, pay: 'none', priors: 0, status: 'Pending' }));

    col.members = []; col.subscriptions = []; col.payments = [];
    let sN = 0, pN = 0, phone = 5550100; const emails = new Set();
    const mkSub = (m, p, start, type, first, status) => {
      const regFee = first ? p.regFee : 0; const due = p.price + regFee - p.discount;
      const sub = { id: 'SUB-' + String(++sN).padStart(4, '0'), memberId: m.id, memberName: m.name, planId: p.id, planName: p.name, start, end: u.addDays(start, p.duration), duration: p.duration, price: p.price, regFee, discount: p.discount, due, type, status, note: '', createdAt: start + 'T09:00:00.000Z' };
      col.subscriptions.push(sub); return sub;
    };
    const mkPay = (m, s, amount, date, method) => {
      const paidBefore = u.sum(col.payments.filter((x) => x.subscriptionId === s.id), (x) => x.paid);
      const remaining = Math.max(0, s.due - paidBefore - amount);
      const pay = { id: 'PAY-' + String(++pN).padStart(4, '0'), receiptNo: 'RCP-' + String(pN).padStart(5, '0'), memberId: m.id, memberName: m.name, subscriptionId: s.id, planId: s.planId, planName: s.planName, total: s.price + s.regFee, discount: s.discount, paid: amount, remaining, method, date, status: remaining === 0 ? 'Paid' : 'Partial', notes: '', receivedBy: 'Nimra Sheikh', createdAt: date + 'T10:00:00.000Z' };
      col.payments.push(pay); return pay;
    };
    specs.forEach((sp, i) => {
      const p = plan(sp.plan); const id = 'FZ-' + (1001 + i);
      const local = sp.name.toLowerCase().replace(/[^a-z]+/g, '.'); let email = local + '@example.com'; if (emails.has(email)) email = local + (i + 1) + '@example.com'; emails.add(email);
      const lastName = sp.name.split(' ').pop(); const father = `${pick(male)} ${lastName}`;
      const curStart = u.addDays(T, -sp.startAgo);
      const m = { id, name: sp.name, father, gender: sp.g === 'M' ? 'Male' : 'Female', dob: `${1984 + Math.floor(rnd() * 22)}-${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}-${String(1 + Math.floor(rnd() * 28)).padStart(2, '0')}`, phone: `0300-${++phone}`, email, address: pick(areas), emergency: `0321-${String(4000000 + Math.floor(rnd() * 999999))}`, emergencyName: father, planId: p.id, planName: p.name, joinDate: curStart, start: curStart, expiry: u.addDays(curStart, p.duration), status: sp.status, goal: pick(goals), medical: i === 3 ? 'Mild asthma; carries an inhaler.' : i === 7 ? 'Previous knee injury (2023). Avoid heavy squats.' : '', trainerId: i % 3 === 0 ? col.trainers[i % col.trainers.length].id : '', createdAt: curStart + 'T09:00:00.000Z' };
      col.members.push(m);
      // earlier periods (oldest first)
      for (let k = sp.priors; k >= 1; k--) {
        const st = u.addDays(curStart, -k * p.duration); if (u.diffDays(T, st) > 215) { continue; }
        const first = k === sp.priors || !col.subscriptions.some((s) => s.memberId === id);
        const s = mkSub(m, p, st, first ? 'New' : 'Renewal', first, 'Active'); mkPay(m, s, s.due, st, pick(methods));
        if (st < m.joinDate) m.joinDate = st;
      }
      const hasPrev = col.subscriptions.some((s) => s.memberId === id);
      const s = mkSub(m, p, curStart, hasPrev ? 'Renewal' : 'New', !hasPrev, sp.status === 'Cancelled' ? 'Cancelled' : sp.status === 'Pending' ? 'Pending' : sp.status === 'Suspended' ? 'Suspended' : 'Active');
      const method = pick(methods);
      if (sp.pay === 'full') mkPay(m, s, s.due, curStart, method);
      else if (sp.pay === 'partial') mkPay(m, s, Math.round(s.due * 0.6 / 500) * 500, curStart, method);
      else if (sp.pay === 'split') { const half = Math.round(s.due / 2 / 500) * 500; mkPay(m, s, half, curStart, method); const d2 = u.addDays(curStart, 10); if (d2 <= T) mkPay(m, s, s.due - half, d2, method); }
      if (sp.status === 'Pending') m.joinDate = curStart;
    });

    /* ---- Class enrolment (only active members; never over capacity) ---- */
    const activeIds = col.members.filter((m) => m.status === 'Active' && m.expiry >= T).map((m) => m.id);
    col.classes.forEach((c, i) => { const n = Math.min(c.capacity - (i % 3), Math.floor(activeIds.length * (0.3 + (i % 4) * 0.08))); c.enrolled = activeIds.filter((_, k) => (k + i) % 3 !== 1).slice(0, Math.max(0, n)); });

    /* ---- Attendance (30 days) ---- */
    col.attendance = []; let aN = 0;
    const addAtt = (type, p, date, ci, co, status) => col.attendance.push({ id: 'ATT-' + String(++aN).padStart(5, '0'), type, personId: p.id, personName: p.name, date, checkIn: ci, checkOut: co, status });
    const tm = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    for (let d = 30; d >= 0; d--) {
      const date = u.addDays(T, -d); const dow = (u.parse(date).getDay() + 6) % 7; if (dow === 6) continue;
      col.members.forEach((m) => {
        if (m.status !== 'Active' || m.start > date || m.expiry < date) return;
        const eveningPerson = (parseInt(m.id.slice(3), 10) % 2) === 0;
        if (rnd() > (dow < 5 ? 0.34 : 0.22)) return;
        const h = eveningPerson ? 17 + Math.floor(rnd() * 4) : 6 + Math.floor(rnd() * 3); const mi = Math.floor(rnd() * 60);
        const late = rnd() < 0.12; const dur = 50 + Math.floor(rnd() * 50);
        const out = d === 0 && rnd() < 0.4 ? '' : tm(Math.min(23, h + Math.floor((mi + dur) / 60)), (mi + dur) % 60);
        if (d === 0 && h * 60 + mi > new Date().getHours() * 60 + new Date().getMinutes()) return; // nobody checks in the future
        addAtt('member', m, date, tm(h, mi), out, late ? 'Late' : 'Present');
      });
      [...col.trainers, ...col.employees].forEach((s, k) => { if (d > 10 || rnd() < 0.08) return; addAtt(s.id.startsWith('TR') ? 'trainer' : 'employee', s, date, tm(8 + (k % 3), Math.floor(rnd() * 30)), d === 0 ? '' : tm(17 + (k % 3), Math.floor(rnd() * 30)), rnd() < 0.1 ? 'Late' : 'Present'); });
    }
    const someActive = col.members.find((m) => m.status === 'Active' && m.expiry >= u.addDays(T, -3));
    if (someActive) addAtt('member', someActive, u.addDays(T, -2), '', '', 'Absent');

    /* ---- Workout and diet plans ---- */
    const act = col.members.filter((m) => m.status === 'Active' && m.expiry >= T);
    const ex = (name, sets, reps, weight, rest, notes = '') => ({ name, sets, reps, weight, rest, notes });
    col.workouts = [
      { id: 'WP-001', name: 'Beginner Strength Block', memberId: act[0].id, trainerId: 'TR-001', goal: 'Build foundational strength', durationWeeks: 8, startDate: u.addDays(T, -10), endDate: u.addDays(T, 46), exercises: [ex('Goblet Squat', 3, '10', '16 kg', '90 sec', 'Keep chest tall'), ex('Dumbbell Bench Press', 3, '8-10', '14 kg each', '90 sec'), ex('Seated Cable Row', 3, '12', '35 kg', '60 sec'), ex('Plank', 3, '40 sec', 'Bodyweight', '45 sec')], createdAt: u.addDays(T, -10) + 'T10:00:00.000Z' },
      { id: 'WP-002', name: 'Fat-Loss Circuit', memberId: act[2].id, trainerId: 'TR-003', goal: 'Lose weight and improve stamina', durationWeeks: 6, startDate: u.addDays(T, -20), endDate: u.addDays(T, 22), exercises: [ex('Kettlebell Swing', 4, '15', '12 kg', '45 sec'), ex('Rowing Machine', 5, '500 m', 'n/a', '60 sec'), ex('Walking Lunges', 3, '20 steps', '8 kg each', '60 sec'), ex('Battle Ropes', 4, '30 sec', 'n/a', '30 sec')], createdAt: u.addDays(T, -20) + 'T10:00:00.000Z' },
      { id: 'WP-003', name: 'Upper/Lower Hypertrophy', memberId: act[4].id, trainerId: 'TR-005', goal: 'Build muscle', durationWeeks: 12, startDate: u.addDays(T, -30), endDate: u.addDays(T, 54), exercises: [ex('Barbell Back Squat', 4, '8', '70 kg', '2 min'), ex('Romanian Deadlift', 3, '10', '60 kg', '2 min'), ex('Overhead Press', 4, '8', '35 kg', '90 sec'), ex('Lat Pulldown', 3, '12', '45 kg', '60 sec')], createdAt: u.addDays(T, -30) + 'T10:00:00.000Z' },
    ];
    const food = (name, qty, cal, p, c, f) => ({ name, qty, calories: cal, protein: p, carbs: c, fats: f });
    col.diets = [
      { id: 'DP-001', name: 'Lean Muscle Gain', memberId: act[4].id, trainerId: 'TR-005', calorieTarget: 2800, goal: 'Build muscle', createdAt: u.addDays(T, -30) + 'T10:00:00.000Z', meals: { Breakfast: [food('Egg omelette (3 eggs)', '1 plate', 330, 21, 2, 25), food('Whole wheat paratha', '1 medium', 180, 5, 28, 6)], Lunch: [food('Chicken karahi (boneless)', '200 g', 360, 44, 6, 18), food('Brown rice', '1 cup', 215, 5, 45, 2)], Dinner: [food('Grilled fish', '200 g', 300, 46, 0, 12), food('Mixed salad + olive oil', '1 bowl', 120, 2, 8, 9)], Snacks: [food('Banana + peanut butter', '1 + 1 tbsp', 280, 8, 40, 11), food('Whey protein shake', '1 scoop', 120, 24, 3, 2)] } },
      { id: 'DP-002', name: 'Weight Management', memberId: act[2].id, trainerId: 'TR-003', calorieTarget: 1800, goal: 'Lose weight', createdAt: u.addDays(T, -20) + 'T10:00:00.000Z', meals: { Breakfast: [food('Oats with milk', '1 bowl', 250, 10, 38, 6)], Lunch: [food('Daal chawal (small)', '1 plate', 420, 15, 70, 7), food('Cucumber raita', '1 bowl', 80, 4, 6, 3)], Dinner: [food('Chicken shorba', '1 bowl', 260, 28, 12, 9), food('Roti (whole wheat)', '1', 100, 3, 18, 2)], Snacks: [food('Roasted chana', '30 g', 110, 6, 17, 2)] } },
    ];

    /* ---- Equipment ---- */
    const eq = (n, name, cat, pd, price, qty, cond, status, next, last, notes, hist) => ({ id: 'EQ-' + String(n).padStart(3, '0'), name, category: cat, purchaseDate: pd, price, quantity: qty, condition: cond, status, maintenanceDate: next, lastMaintenance: last, notes, history: hist || [] });
    col.equipment = [
      eq(1, 'Commercial Treadmill', 'Cardio', u.addDays(T, -700), 380000, 4, 'Good', 'Available', u.addDays(T, 21), u.addDays(T, -70), 'Belt lubrication every quarter.', [{ date: u.addDays(T, -70), note: 'Belt lubricated and calibrated', cost: 6000 }]),
      eq(2, 'Flat Bench Press', 'Strength', u.addDays(T, -900), 85000, 5, 'Good', 'Available', u.addDays(T, 90), u.addDays(T, -90), '', []),
      eq(3, 'Spin Bike', 'Cardio', u.addDays(T, -1100), 90000, 6, 'Fair', 'Under Maintenance', u.addDays(T, 2), u.addDays(T, -30), 'Two bikes have loose pedals.', [{ date: u.addDays(T, -30), note: 'Chain replaced on bike 3', cost: 4500 }]),
      eq(4, 'Power Rack', 'Strength', u.addDays(T, -600), 210000, 3, 'Excellent', 'Available', u.addDays(T, 120), u.addDays(T, -60), '', []),
      eq(5, 'Dumbbell Set (2-40 kg)', 'Free Weights', u.addDays(T, -1000), 450000, 2, 'Good', 'Available', '', '', '', []),
      eq(6, 'Cable Crossover Machine', 'Strength', u.addDays(T, -500), 320000, 1, 'Good', 'Available', u.addDays(T, -6), u.addDays(T, -96), 'Cable inspection is overdue.', []),
      eq(7, 'Rowing Machine', 'Cardio', u.addDays(T, -400), 120000, 2, 'Good', 'Available', u.addDays(T, 45), u.addDays(T, -45), '', []),
      eq(8, 'Leg Press Machine', 'Strength', u.addDays(T, -1300), 260000, 1, 'Poor', 'Damaged', '', u.addDays(T, -200), 'Hydraulic seal leaking. Awaiting a replacement part.', []),
      eq(9, 'Yoga Mats', 'Studio', u.addDays(T, -200), 36000, 30, 'Good', 'Available', '', '', 'Replace every 12 months.', []),
      eq(10, 'Elliptical Trainer', 'Cardio', u.addDays(T, -1800), 150000, 2, 'Poor', 'Retired', '', u.addDays(T, -400), 'Retired after repeated faults.', []),
      eq(11, 'Kettlebells (4-32 kg)', 'Free Weights', u.addDays(T, -300), 95000, 1, 'Excellent', 'Available', '', '', '', []),
      eq(12, 'Smith Machine', 'Strength', u.addDays(T, -800), 240000, 1, 'Good', 'Available', u.addDays(T, 12), u.addDays(T, -78), '', []),
    ];

    /* ---- Expenses (6 months). Salaries are real: sum of current staff pay. ---- */
    col.expenses = []; let eN = 0;
    const addExp = (cat, desc, amount, date, method, notes = '', staffId = '') => date <= T && col.expenses.push({ id: 'EXP-' + String(++eN).padStart(4, '0'), category: cat, description: desc, amount, date, method, notes, staffId, createdAt: date + 'T12:00:00.000Z' });
    u.lastMonths(6).forEach((mk, i) => {
      const day = (n) => `${mk}-${String(n).padStart(2, '0')}`;
      addExp('Rent', 'Monthly premises rent', 45000, day(1), 'Bank Transfer');
      addExp('Electricity', 'LESCO electricity bill', 22000 + Math.floor(rnd() * 8000), day(12), 'Cash');
      addExp('Water', 'Water supply', 3500, day(10), 'Cash');
      [...col.trainers, ...col.employees].forEach((s) => { if (s.joinDate <= day(28)) addExp('Salaries', `Salary: ${s.name}`, s.salary, day(28), 'Bank Transfer', '', s.id); });
      if (i % 2 === 0) addExp('Marketing', 'Instagram and flyer campaign', 8000 + Math.floor(rnd() * 6000), day(15), 'Card');
      if (i % 3 === 1) addExp('Maintenance', 'Equipment servicing', 12000, day(20), 'Cash');
    });
    addExp('Equipment', 'New resistance bands and foam rollers', 22000, u.addDays(T, -14), 'Card');
    addExp('Other Expenses', 'Cleaning supplies', 5500, u.addDays(T, -6), 'Cash');

    /* ---- Inquiries ---- */
    const inq = (n, name, phone, email, subject, message, days, status, notes = '', memberId = '') => ({ id: 'INQ-' + String(n).padStart(4, '0'), name, phone, email, subject, message, date: u.addDays(T, -days), status, notes, memberId, source: 'Contact form', createdAt: u.addDays(T, -days) + 'T11:00:00.000Z' });
    col.inquiries = [
      inq(1, 'Usama Tariq', '0300-7778899', 'usama@example.com', 'Membership details', 'Please share details about the Standard plan and whether the locker is included.', 0, 'New'),
      inq(2, 'Hina Farooq', '0312-5551234', 'hina.f@example.com', 'Ladies timings', 'Do you have women-only timings in the morning?', 1, 'New'),
      inq(3, 'Waleed Anjum', '0333-4567890', 'waleed@example.com', 'Corporate membership', 'We are a team of 15 and would like a group discount.', 3, 'Contacted', 'Called on Monday. Sending a proposal for 15 members.'),
      inq(4, 'Sadia Noor', '0345-1112223', 'sadia@example.com', 'Personal training', 'What are the rates for one-to-one coaching?', 5, 'Interested', 'Wants a trial session this weekend.'),
      inq(5, 'Arslan Mehmood', '0321-9998887', 'arslan@example.com', 'Trial pass', 'Can I try one day before joining?', 9, 'Converted', 'Joined on the Basic plan.'),
      inq(6, 'Tehseen Raja', '0301-2468101', '', 'Parking', 'Is there parking for cars at the gym?', 12, 'Rejected', 'Question answered. No follow-up needed.'),
    ];

    /* ---- Users (demo only: plain text, NOT secure) ---- */
    col.users = [
      { id: 'USR-001', name: 'Admin User', email: 'admin@fitzone.com', password: 'admin123', role: 'Admin', status: 'Active' },
      { id: 'USR-002', name: 'Hamza Malik', email: 'trainer@fitzone.com', password: 'trainer123', role: 'Trainer', status: 'Active', trainerId: 'TR-001' },
      { id: 'USR-003', name: 'Nimra Sheikh', email: 'reception@fitzone.com', password: 'reception123', role: 'Receptionist', status: 'Active' },
    ];

    /* ---- Settings ---- */
    col.settings = { gymName: 'FitZone Gym', tagline: 'Stronger every day.', logo: '', address: 'Plot 24, Main Boulevard, Gulberg III, Lahore, Pakistan', phone: '+92 300 1234567', email: 'hello@fitzone.com', website: 'www.fitzone.example', openingHours: [{ days: 'Monday to Saturday', time: '6:00 AM to 11:00 PM' }, { days: 'Sunday', time: '8:00 AM to 2:00 PM' }], currency: 'PKR', dateFormat: 'DD MMM YYYY', theme: 'light', foundedYear: 2014, dashboard: { alerts: true, charts: true, tables: true } };

    /* ---- Website content ---- */
    const prog = (id, name, icon, img, description, level) => ({ id, name, icon, image: IMG(img, 800), description, level });
    col.content = {
      hero: { title: 'Transform Your Body, Transform Your Life', subtitle: 'Stronger every day.', description: 'Lahore’s premium training floor: certified coaches, a full range of group classes and equipment that is serviced on schedule.', image: IMG('photo-1534438327276-14e5300c3a48', 2000) },
      about: {
        intro: 'FitZone began in 2014 as a single training floor in Gulberg with eight racks and a belief that good coaching should not be a luxury. Today we are a full-service club for beginners, lifters and everyone in between.',
        mission: 'To make safe, effective and enjoyable fitness accessible to everyone in our community.',
        vision: 'To be the most trusted gym in Lahore, known for results, respect and a culture where every member belongs.',
        philosophy: 'Train smart, recover well, eat properly and stay consistent. We coach the person, not just the workout, and we measure progress by how members feel and perform, not by what they weigh.',
        history: [{ year: '2014', text: 'FitZone opens in Gulberg with 8 racks and 3 coaches.' }, { year: '2017', text: 'Group studio launches with yoga, Zumba and HIIT.' }, { year: '2021', text: 'Facility doubles in size with a dedicated CrossFit zone.' }, { year: '2024', text: 'We pass 1,000 members trained and open our nutrition desk.' }],
        achievements: [{ value: '1,000+', label: 'Members transformed' }, { value: '12', label: 'Local competition podiums' }, { value: '4.9/5', label: 'Average member rating' }, { value: '10+', label: 'Years serving Lahore' }],
        whyChoose: [{ title: 'Certified coaches', text: 'Every trainer holds a recognised certification and keeps training.' }, { title: 'Serviced equipment', text: 'Machines are inspected on a fixed schedule and fixed fast.' }, { title: 'Flexible plans', text: 'Monthly to annual memberships with simple, upfront pricing.' }, { title: 'A welcoming floor', text: 'No ego lifting, no judgement. Beginners are our favourite members.' }],
        facilities: ['Air-conditioned training floor', 'Cardio zone with 14 machines', 'Free-weight and power rack area', 'Group studio', 'Clean locker and shower rooms', 'Nutrition desk', 'Free parking'],
      },
      services: [{ icon: 'dumbbell', title: 'Strength and free weights', text: 'Racks, platforms and dumbbells up to 40 kg.' }, { icon: 'heart-pulse', title: 'Cardio zone', text: 'Treadmills, bikes, rowers and ellipticals.' }, { icon: 'users', title: 'Group classes', text: 'Yoga, Zumba, HIIT, CrossFit and more every day.' }, { icon: 'salad', title: 'Nutrition coaching', text: 'Practical meal plans built around local food.' }, { icon: 'shower-head', title: 'Lockers and showers', text: 'Clean changing rooms with secure lockers.' }, { icon: 'user-check', title: 'Personal training', text: 'One-to-one coaching tailored to your goals.' }],
      programs: [
        prog('weight', 'Weight Training', 'dumbbell', 'photo-1534438327276-14e5300c3a48', 'Build muscle and bone density with coached free-weight work.', 'All levels'),
        prog('cardio', 'Cardio Training', 'heart-pulse', 'photo-1538805060514-97d9cc17730c', 'Improve stamina and heart health with machines and intervals.', 'All levels'),
        prog('body', 'Bodybuilding', 'trophy', 'photo-1583454110551-21f2fa2afe61', 'Hypertrophy programming for physique goals.', 'Intermediate'),
        prog('cross', 'CrossFit', 'flame', 'photo-1517836357463-d25dfeac3438', 'Constantly varied functional movement at high intensity.', 'Intermediate'),
        prog('yoga', 'Yoga', 'flower-2', 'photo-1518611012118-696072aa579a', 'Mobility, breath and balance for body and mind.', 'Beginner'),
        prog('zumba', 'Zumba', 'music', 'photo-1518310383802-640c2de311b2', 'Dance-based cardio that never feels like a workout.', 'All levels'),
        prog('strength', 'Strength Training', 'zap', 'photo-1581009146145-b5ef050c2e1e', 'Progressive barbell training for real, lasting strength.', 'Beginner to advanced'),
        prog('pt', 'Personal Training', 'user-check', 'photo-1571019613454-1cb2f99b2d8b', 'Private coaching with a plan designed around you.', 'All levels'),
      ],
      gallery: [
        { id: 'G1', url: IMG('photo-1540497077202-7c8a3999166f', 1400), caption: 'Main training floor', category: 'Gym interior' },
        { id: 'G2', url: IMG('photo-1534438327276-14e5300c3a48', 1400), caption: 'Free-weight zone', category: 'Equipment' },
        { id: 'G3', url: IMG('photo-1517836357463-d25dfeac3438', 1400), caption: 'Power racks', category: 'Equipment' },
        { id: 'G4', url: IMG('photo-1571019613454-1cb2f99b2d8b', 1400), caption: 'Coached training session', category: 'Training sessions' },
        { id: 'G5', url: IMG('photo-1518611012118-696072aa579a', 1400), caption: 'Morning yoga class', category: 'Group activities' },
        { id: 'G6', url: IMG('photo-1583454110551-21f2fa2afe61', 1400), caption: 'Dumbbell rack', category: 'Equipment' },
        { id: 'G7', url: IMG('photo-1518310383802-640c2de311b2', 1400), caption: 'Zumba night', category: 'Group activities' },
        { id: 'G8', url: IMG('photo-1558611848-73f7eb4001a1', 1400), caption: 'Cardio zone', category: 'Gym interior' },
        { id: 'G9', url: IMG('photo-1526506118085-60ce8714f8c5', 1400), caption: 'Annual strength challenge', category: 'Fitness events' },
        { id: 'G10', url: IMG('photo-1581009146145-b5ef050c2e1e', 1400), caption: 'Barbell coaching', category: 'Training sessions' },
      ],
      testimonials: [
        { id: 'T1', name: 'Hassan Ali', role: 'Member for 2 years', quote: 'The trainers make every session count. I dropped 14 kg and I have never felt stronger.', rating: 5 },
        { id: 'T2', name: 'Zara Malik', role: 'Yoga and Zumba member', quote: 'A welcoming environment, spotless equipment and classes I genuinely look forward to.', rating: 5 },
        { id: 'T3', name: 'Faisal Mahmood', role: 'Premium member', quote: 'Personal training plus the nutrition desk fixed what years of guessing could not.', rating: 5 },
        { id: 'T4', name: 'Hira Imtiaz', role: 'Member for 8 months', quote: 'I was nervous about joining a gym. The team made it easy from the very first day.', rating: 4 },
      ],
      faqs: [
        { id: 'F1', q: 'Can beginners join FitZone?', a: 'Absolutely. Every new member gets a basic fitness assessment and a coach helps you choose a safe starting point.' },
        { id: 'F2', q: 'Can I change my membership plan later?', a: 'Yes. Visit reception and we will help you upgrade or switch. Any unused time is reviewed case by case.' },
        { id: 'F3', q: 'Do you have a registration fee?', a: 'The Basic and Standard plans include a one-time registration fee. Premium and Annual plans waive it.' },
        { id: 'F4', q: 'Are there women-only timings?', a: 'Yes. Our morning yoga and Zumba classes are women-focused, and the floor has dedicated quiet hours. Call us for the current schedule.' },
        { id: 'F5', q: 'Can I freeze my membership?', a: 'Memberships can be suspended for medical reasons or travel. Speak to reception with supporting details.' },
        { id: 'F6', q: 'What should I bring?', a: 'A towel, water bottle and clean indoor training shoes. Lockers are available for your belongings.' },
      ],
      articles: [
        { id: 'A1', title: 'Five strength basics every beginner should learn first', category: 'Training', date: u.addDays(T, -10), author: 'Hamza Malik', image: IMG('photo-1534438327276-14e5300c3a48', 900), excerpt: 'Skip the confusion. These five movement patterns are the foundation of nearly every good program.', body: 'Strength training does not need to be complicated. Most effective programs are built on five patterns: squat, hinge, push, pull and carry.\n\nStart with bodyweight or light loads and focus on clean technique. A goblet squat teaches depth and posture, a Romanian deadlift teaches you to hinge at the hips, and a push-up or dumbbell press covers pushing.\n\nPulling can be rows or lat pulldowns, and loaded carries such as a farmer’s walk build grip and core strength. Train each pattern two to three times a week and add a little weight or one extra rep when it feels easy. Consistency beats intensity every time.' },
        { id: 'A2', title: 'Eating for muscle on a Pakistani kitchen budget', category: 'Nutrition', date: u.addDays(T, -24), author: 'Danish Qureshi', image: IMG('photo-1490645935967-10de6ba17061', 900), excerpt: 'Daal, eggs, chicken and yoghurt can do most of the heavy lifting. Here is how to plan a week.', body: 'You do not need expensive supplements to build muscle. Eggs, daal, chana, chicken, milk and yoghurt are affordable, high-quality protein sources found in nearly every home.\n\nAim for a palm-sized portion of protein at each meal, add carbohydrates such as rice or roti around your training, and keep vegetables on the plate.\n\nPrepare daal and chicken in batches at the start of the week so a healthy meal is always ready. If your appetite is small, add a glass of milk or a banana shake between meals.' },
        { id: 'A3', title: 'Why recovery days make you stronger', category: 'Recovery', date: u.addDays(T, -40), author: 'Ayesha Khan', image: IMG('photo-1518611012118-696072aa579a', 900), excerpt: 'Muscle is built while you rest. Here is how to recover well without losing momentum.', body: 'Training is the stimulus, but adaptation happens during recovery. Without enough sleep and rest days, performance stalls and injuries creep in.\n\nTarget seven to nine hours of sleep and schedule at least one full rest day each week. On lighter days, try yoga, a brisk walk or 15 minutes of mobility work to stay loose.\n\nIf you feel persistently sore, tired or unmotivated, that is your body asking for a deload. Reduce volume for a week and return fresher.' },
      ],
      social: { facebook: 'https://facebook.com/', instagram: 'https://instagram.com/', twitter: 'https://twitter.com/', youtube: 'https://youtube.com/', whatsapp: 'https://wa.me/923001234567' },
    };

    return col;
  }
  const counters = {};
  Object.defineProperty(FZ, 'seed', { value: { build: () => { const c = build(); FZ.seed.counters = {}; const pre = { members: 'FZ', plans: 'PLN', subscriptions: 'SUB', payments: 'PAY', trainers: 'TR', employees: 'EMP', classes: 'CLS', attendance: 'ATT', workouts: 'WP', diets: 'DP', equipment: 'EQ', expenses: 'EXP', inquiries: 'INQ', users: 'USR' }; Object.entries(pre).forEach(([k, p]) => { FZ.seed.counters[p] = Math.max(...c[k].map((r) => parseInt(r.id.replace(/\D/g, ''), 10)), 0) + 1; }); FZ.seed.counters.RCP = c.payments.length + 1; return c; }, counters }, writable: true });
})(window.FZ);
