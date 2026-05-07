const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'drip_admin_jwt_2024_secret_key';
const SSO_SECRET = 'drip_sso_super_secret_2024';

app.use(express.json({ limit: '10mb' }));
app.use(cors());
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));

// MongoDB Atlas/Cloud ready connection
const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/dripclient';
mongoose.connect(mongoURI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log('✅ MongoDB Connected')).catch(err => console.error('❌ MongoDB Error:', err));

// Schemas
const adminSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
});
const Admin = mongoose.model('Admin', adminSchema);

const dripUserSchema = new mongoose.Schema({
    dripId: { type: String, unique: true, required: true },
    username: { type: String, required: true, unique: true },
    password: String,
    balance: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    lastLogin: Date,
    createdAt: { type: Date, default: Date.now }
});
const DripUser = mongoose.model('DripUser', dripUserSchema);

// HTML Template (Embedded)
const HTML_TEMPLATE = `<!DOCTYPE html>
<html lang="bn">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>👑 Drip Client Admin Panel</title>
    <style>
        *{margin:0;padding:0;box-sizing:border-box}body{font-family:'Segoe UI',sans-serif;background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);min-height:100vh}.container{max-width:1400px;margin:0 auto;padding:20px}
        .login-container{display:flex;justify-content:center;align-items:center;min-height:100vh}.login-box{background:white;padding:50px;border-radius:20px;box-shadow:0 20px 40px rgba(0,0,0,.1);width:100%;max-width:400px;text-align:center}
        .login-box h2{color:#333;margin-bottom:30px}.login-box input{width:100%;padding:15px;margin:15px 0;border:2px solid #eee;border-radius:10px;font-size:16px;transition:border .3s}.login-box input:focus{border-color:#667eea;outline:none}
        .btn{padding:15px 30px;border:none;border-radius:10px;cursor:pointer;font-size:16px;font-weight:600;transition:all .3s;width:100%;margin:10px 0}.btn-primary{background:#667eea;color:white}.btn:hover{transform:translateY(-2px);box-shadow:0 10px 20px rgba(0,0,0,.2)}
        .dashboard{display:none}.header{background:rgba(255,255,255,.95);backdrop-filter:blur(20px);padding:25px 40px;border-radius:20px;margin-bottom:30px;display:flex;justify-content:space-between;align-items:center;box-shadow:0 15px 35px rgba(0,0,0,.1)}
        .stats-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:25px;margin-bottom:30px}.stat-card{background:white;padding:35px 25px;border-radius:20px;text-align:center;box-shadow:0 15px 35px rgba(0,0,0,.1);transition:all .3s}
        .stat-card:hover{transform:translateY(-10px)}.stat-number{font-size:2.8em;font-weight:700;color:#667eea;margin-bottom:10px}.stat-label{color:#666;font-size:1.2em}
        .quick-actions{background:white;padding:35px;border-radius:20px;margin:30px 0;box-shadow:0 15px 35px rgba(0,0,0,.1)}.quick-actions h3{margin-bottom:25px;color:#333}
        .quick-input-group{display:flex;gap:15px;flex-wrap:wrap;align-items:center}.quick-input-group input{flex:1;min-width:250px;padding:15px;border:2px solid #eee;border-radius:10px;font-size:16px}
        .sso-success{background:#d4edda;color:#155724;padding:20px;border-radius:15px;margin:20px 0;border:1px solid #c3e6cb;animation:slideIn .5s ease}@keyframes slideIn{from{opacity:0;transform:translateY(-20px)}}
        .users-table{background:white;border-radius:20px;overflow:hidden;box-shadow:0 15px 35px rgba(0,0,0,.1)}.users-table table{width:100%;border-collapse:collapse}
        .users-table th,.users-table td{padding:20px;text-align:left}.users-table th{background:#f8f9ff;font-weight:600;color:#333}.users-table tr:hover{background:#f8f9ff}
        .status-active{color:#28a745;font-weight:700}.status-inactive{color:#dc3545;font-weight:700}.action-buttons{display:flex;gap:10px;flex-wrap:wrap}
        .impersonate-btn{background:#28a745!important}.sso-btn{background:#007bff!important}.create-btn{background:#17a2b8!important}
        @media(max-width:768px){.stats-grid{grid-template-columns:1fr 1fr}.quick-input-group{flex-direction:column}.quick-input-group input{min-width:auto}}
        .modal{display:none;position:fixed;z-index:1000;left:0;top:0;width:100%;height:100%;background:rgba(0,0,0,.5);animation:fadeIn .3s}.modal-content{background:white;margin:10% auto;padding:30px;border-radius:20px;width:90%;max-width:500px;max-height:80vh;overflow-y:auto}
        .close{position:absolute;right:20px;top:20px;font-size:30px;cursor:pointer;color:#999}.close:hover{color:#333}
    </style>
</head>
<body>
    <div id="loginSection" class="login-container">
        <div class="login-box">
            <h2>👑 Drip Client Admin</h2>
            <p style="color:#666;margin-bottom:30px">Default: <strong>admin</strong> / <strong>admin123</strong></p>
            <form id="loginForm">
                <input type="text" id="username" placeholder="👤 Username" required>
                <input type="password" id="password" placeholder="🔒 Password" required>
                <button type="submit" class="btn btn-primary">🚀 Login করুন</button>
            </form>
        </div>
    </div>

    <div id="dashboard" class="container dashboard">
        <div class="header">
            <div><h1>👑 Drip Client Admin Panel</h1><p>Real-time Control + SSO Login</p></div>
            <button id="logoutBtn" class="btn" style="background:#dc3545;color:white;width:auto;padding:15px 25px">🚪 Logout</button>
        </div>

        <div class="stats-grid" id="statsGrid">
            <div class="stat-card"><div class="stat-number" id="totalUsers">0</div><div class="stat-label">Total Users</div></div>
            <div class="stat-card"><div class="stat-number" id="activeUsers" style="color:#28a745">0</div><div class="stat-label">Active Users</div></div>
            <div class="stat-card"><div class="stat-number" id="totalBalance" style="color:#28a745">$0</div><div class="stat-label">Total Balance</div></div>
        </div>

        <div class="quick-actions">
            <h3>⚡ Quick Actions</h3>
            <div class="quick-input-group">
                <input type="text" id="quickUsername" placeholder="Username লিখুন (যেমন: testuser)">
                <button id="quickSSO" class="btn sso-btn">🔗 Drip Client Login</button>
                <button id="createUserBtn" class="btn create-btn">➕ New User</button>
            </div>
            <div id="ssoResult"></div>
        </div>

        <div class="users-table">
            <table><thead><tr><th>ID</th><th>Username</th><th>Balance</th><th>Status</th><th>Last Login</th><th>Actions</th></tr></thead>
            <tbody id="usersTable"><tr><td colspan="6" style="text-align:center;padding:50px;color:#999">Loading...</td></tr></tbody></table>
        </div>
    </div>

    <script>
        const API_BASE = '/api/admin';
        let authToken = localStorage.getItem('adminToken');

        if(authToken) verifyToken().then(ok=>{if(ok){showDashboard();loadData()}});

        document.getElementById('loginForm').addEventListener('submit',async e=>{
            e.preventDefault();
            const username=document.getElementById('username').value,password=document.getElementById('password').value;
            try{
                const btn=document.querySelector('.btn-primary');btn.textContent='Loading...';btn.disabled=true;
                const res=await fetch(\`\${API_BASE}/login\`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password})});
                const data=await res.json();
                if(res.ok){authToken=data.token;localStorage.setItem('adminToken',authToken);showDashboard();loadData()}
                else alert(data.error)
            }catch(e){alert('❌ Connection error: '+e.message)}
            finally{document.querySelector('.btn-primary').textContent='🚀 Login করুন';document.querySelector('.btn-primary').disabled=false}
        });

        async function verifyToken(){try{const res=await fetch(\`\${API_BASE}/stats\`,{headers:{'Authorization':\`Bearer \${authToken}\`}});return res.ok}catch{return false}}

        function showDashboard(){document.getElementById('loginSection').style.display='none';document.getElementById('dashboard').style.display='block'}

        async function loadData(){loadStats();loadUsers()}
        async function loadStats(){try{const res=await fetch(\`\${API_BASE}/stats\`,{headers:{'Authorization':\`Bearer \${authToken}\`}});const stats=await res.json();document.getElementById('totalUsers').textContent=stats.totalUsers;document.getElementById('activeUsers').textContent=stats.activeUsers;document.getElementById('totalBalance').textContent=\`\\$${stats.totalBalance.toLocaleString()}\`}catch(e){console.error('Stats error:',e)}}
        async function loadUsers(){try{const res=await fetch(\`\${API_BASE}/users\`,{headers:{'Authorization':\`Bearer \${authToken}\`}});const users=await res.json();document.getElementById('usersTable').innerHTML=users.length?users.map(u=>`<tr><td>\${u._id.slice(-6)}</td><td><strong>\${u.username}</strong></td><td>$${u.balance.toLocaleString()}</td><td><span class="status-\${u.status}">\${u.status}</span></td><td>\${u.lastLogin?new Date(u.lastLogin).toLocaleString('bn-BD'):'Never'}</td><td><div class="action-buttons"><button class="btn impersonate-btn" onclick="impersonateUser('\${u._id}')">👤 Login As</button><button class="btn sso-btn" onclick="quickSSO('\${u.username}')">🔗 SSO</button></div></td></tr>`).join(''):'<tr><td colspan="6" style="text-align:center;padding:50px;color:#999">No users</td></tr>'}catch(e){console.error('Users error:',e)}}

        document.getElementById('quickSSO').addEventListener('click',async()=>{
            const username=document.getElementById('quickUsername').value.trim();
            if(!username)return alert('❌ Username দিন!');
            try{
                const btn=document.getElementById('quickSSO');btn.textContent='⏳ Loading...';btn.disabled=true;
                const res=await fetch(\`\${API_BASE}/sso-drip-login\`,{method:'POST',headers:{'Content-Type':'application/json','Authorization':\`Bearer \${authToken}\`},body:JSON.stringify({username})});
                const data=await res.json();
                if(res.ok){showSSOResult(data);document.getElementById('quickUsername').value=''}else alert(data.error)
            }catch(e){alert('❌ Error: '+e.message)}
            finally{document.getElementById('quickSSO').textContent='🔗 Drip Client Login';document.getElementById('quickSSO').disabled=false}
        });

        function showSSOResult(data){
            document.getElementById('ssoResult').innerHTML=\`
                <div class="sso-success">
                    <strong>✅ \${data.message}</strong><br><br>
                    <div style="font-size:14px;margin:10px 0">💰 Balance: \\$${data.user.balance.toLocaleString()}<br>🆔 ID: \${data.user.id.slice(-8)}</div>
                    <a href="\${data.dripUrl}" target="_blank" class="btn sso-btn" style="margin-top:15px;padding:12px 25px;display:inline-block">🚀 Drip Client Login</a>
                    <button onclick="this.parentElement.parentElement.remove()" style="background:none;border:none;color:#999;cursor:pointer;margin-left:15px;font-size:18px">✕</button>
                </div>\`
        }

        window.impersonateUser=async userId=>{
            if(!confirm('এই user হয়ে login করবেন?'))return;
            try{
                const res=await fetch(\`\${API_BASE}/impersonate\`,{method:'POST',headers:{'Content-Type':'application/json','Authorization':\`Bearer \${authToken}\`},body:JSON.stringify({userId})});
                const data=await res.json();
                if(res.ok)window.open(data.dripUrl,'_blank');else alert(data.error)
            }catch(e){alert('❌ Error: '+e.message)}
        };

        window.quickSSO=username=>{document.getElementById('quickUsername').value=username;document.getElementById('quickSSO').click()};

        document.getElementById('createUserBtn').addEventListener('click',()=>{
            const username=prompt('Username:'),password=prompt('Password (ফাঁকা=123456):')||'123456',balance=prompt('Balance (ফাঁকা=0):')||'0';
            if(username)fetch(\`\${API_BASE}/users\`,{method:'POST',headers:{'Content-Type':'application/json','Authorization':\`Bearer \${authToken}\`},body:JSON.stringify({username,password,balance:parseFloat(balance)})}).then(r=>r.json()).then(d=>{if(d.success){alert(d.defaultLogin);loadUsers()}else alert(d.error)})
        });

        document.getElementById('logoutBtn').addEventListener('click',()=>{
            localStorage.removeItem('adminToken');authToken=null;
            document.getElementById('loginSection').style.display='flex';document.getElementById('dashboard').style.display='none'
        });

        setInterval(loadData,30000);
    </script>
</body></html>`;

// Middleware
const verifyAdminToken = (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '') || req.cookies.token;
    if (!token) return res.status(401).json({ error: 'Access denied. No token.' });
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.admin = decoded;
        next();
    } catch (error) {
        res.status(401).json({ error: 'Invalid token' });
    }
};

// Routes
app.post('/api/admin/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        let admin = await Admin.findOne({ username });
        
        if (!admin) {
            // Auto create admin if not exists
            const hashedPassword = await bcrypt.hash(password || 'admin123', 10);
            admin = new Admin({ username: 'admin', password: hashedPassword });
            await admin.save();
        } else if (!await bcrypt.compare(password || 'admin123', admin.password)) {
            return res.status(400).json({ error: '❌ Invalid credentials' });
        }
        
        const token = jwt.sign({ id: admin._id, username }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ 
            success: true, 
            token, 
            message: '✅ Login successful',
            defaultCreds: 'admin / admin123'
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// SSO Routes
app.post('/api/admin/sso-drip-login', verifyAdminToken, async (req, res) => {
    try {
        const { username } = req.body;
        let dripUser = await DripUser.findOne({ username });
        
        if (!dripUser) return res.status(404).json({ error: '❌ User not found' });
        
        const ssoToken = jwt.sign({
            userId: dripUser.dripId, username: dripUser.username,
            adminId: req.admin.id, type: 'sso'
        }, SSO_SECRET, { expiresIn: '15m' });
        
        dripUser.lastLogin = new Date();
        await dripUser.save();
        
        res.json({
            success: true,
            ssoToken,
            dripUrl: \`http://your-drip-client.com/?sso=\${ssoToken}\`,
            message: \`✅ Login: \${dripUser.username}\`,
            user: { id: dripUser.dripId, username: dripUser.username, balance: dripUser.balance }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/admin/impersonate', verifyAdminToken, async (req, res) => {
    try {
        const { userId } = req.body;
        const dripUser = await DripUser.findById(userId);
        if (!dripUser) return res.status(404).json({ error: '❌ User not found' });
        
        const token = jwt.sign({
            userId: dripUser.dripId, username: dripUser.username,
            adminId: req.admin.id, impersonate: true
        }, SSO_SECRET, { expiresIn: '1h' });
        
        dripUser.lastLogin = new Date();
        await dripUser.save();
        
        res.json({
            success: true,
            impersonateToken: token,
            dripUrl: \`http://your-drip-client.com/?impersonate=\${token}\`,
            message: \`👤 Impersonate: \${dripUser.username}\`
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Users CRUD
app.get('/api/admin/users', verifyAdminToken, async (req, res) => {
    const { search } = req.query;
    let query = search ? { username: { $regex: search, $options: 'i' } } : {};
    const users = await DripUser.find(query).sort({ lastLogin: -1 }).limit(100);
    res.json(users);
});

app.post('/api/admin/users', verifyAdminToken, async (req, res) => {
    try {
        const { username, password = '123456', balance = 0 } = req.body;
        const existing = await DripUser.findOne({ username });
        if (existing) return res.status(400).json({ error: '❌ Username exists' });
        
        const hashed = await bcrypt.hash(password, 10);
        const user = new DripUser({
            dripId: uuidv4(),
            username,
            password: hashed,
            balance: parseFloat(balance)
        });
        await user.save();
        
        res.json({
            success: true,
            user,
            defaultLogin: \`Username: \${username}, Password: \${password}\`
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Stats
app.get('/api/admin/stats', verifyAdminToken, async (req, res) => {
    const total = await DripUser.countDocuments();
    const active = await DripUser.countDocuments({ status: 'active' });
    const balance = await DripUser.aggregate([{ $group: { _id: null, total: { $sum: '$balance' } } }]);
    
    res.json({
        totalUsers: total,
        activeUsers: active,
        totalBalance: balance[0]?.total || 0
    });
});

// Serve Admin Panel
app.get('/', (req, res) => res.send(HTML_TEMPLATE));
app.get('/admin', (req, res) => res.send(HTML_TEMPLATE));

// 404
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// Start Server
const server = app.listen(PORT, () => {
    console.log(`\\n🚀 Drip Admin Panel: http://localhost:${PORT}`);
    console.log(`👤 Login: admin / admin123`);
    console.log(`📱 Drip Client SSO URL: http://your-drip-client.com/?sso=TOKEN`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, closing server...');
    server.close(() => mongoose.connection.close());
});
