import React, { useState, useEffect } from 'react';
import { ShieldAlert, Users, Trophy, DollarSign, Trash2, CheckCircle2, AlertTriangle, Activity, Lock, Globe, Smartphone, Monitor, LogOut, Plus, Edit, Check, X, Sparkles } from 'lucide-react';

interface SuperAdminDashboardProps {
  userEmail: string;
  onLogout: () => void;
  onUpdateCredits: (newCredits: number) => void;
  credits: number;
  onClose: () => void;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  userEmail,
  onLogout,
  onUpdateCredits,
  credits,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'live' | 'users' | 'cues' | 'arenas' | 'tables' | 'rooms' | 'rewards'>('users');
  
  // 1. Users Catalog
  const [usersList, setUsersList] = useState(() => {
    try {
      const saved = localStorage.getItem('pool_users_catalog');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: '1', name: 'Hassan Ali', email: 'hassan.ali62313@gmail.com', role: 'Super Admin', vip: true, tier: 'Diamond 💎', balance: credits, blocked: false },
      { id: '2', name: 'Alex Vance', email: 'alex.vance@pool.com', role: 'Player', vip: true, tier: 'Diamond 💎', balance: 1250000, blocked: false },
      { id: '3', name: 'Elena Sterling', email: 'elena@pool.com', role: 'Player', vip: false, tier: 'Platinum 👑', balance: 550000, blocked: false },
      { id: '4', name: 'Viktor Rostov', email: 'viktor@pool.com', role: 'Player', vip: false, tier: 'Gold 🥇', balance: 740200, blocked: false },
    ];
  });

  // 2. Cues Catalog
  const [cues, setCues] = useState(() => {
    try {
      const saved = localStorage.getItem('pool_cues_catalog');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'mahogany', name: 'Classic Walnut & Mahogany', price: 0, power: 5, aim: 5, spin: 5, available: true },
      { id: 'carbon', name: 'Matte Carbon-Fiber Elite', price: 15000, power: 8, aim: 7, spin: 7, available: true },
      { id: 'gold_ebony', name: 'Obsidian Gold-Inlaid Cue', price: 50000, power: 10, aim: 10, spin: 9, available: true },
    ];
  });

  // 3. Arenas / Countries Catalog
  const [arenas, setArenas] = useState(() => {
    try {
      const saved = localStorage.getItem('pool_arenas_catalog');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'pk', country: 'Pakistan', flag: '🇵🇰', name: 'Lahore Royal Billiards Club', entry: 1000, prize: 1900, active: true },
      { id: 'uae', country: 'United Arab Emirates', flag: '🇦🇪', name: 'Dubai Burj Al Arab Luxury Lounge', entry: 5000, prize: 9500, active: true },
      { id: 'uk', country: 'United Kingdom', flag: '🇬🇧', name: 'London Westminster Cue Club', entry: 10000, prize: 19000, active: true },
      { id: 'jp', country: 'Japan', flag: '🇯🇵', name: 'Tokyo Neon Neon Billiards Arena', entry: 25000, prize: 47500, active: true },
    ];
  });

  // 4. Tables Catalog
  const [tables, setTables] = useState(() => {
    try {
      const saved = localStorage.getItem('pool_tables_catalog');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'crimson', name: 'Tournament Crimson Red Felt', price: 0, felt: 'crimson' },
      { id: 'emerald', name: 'Classic Emerald Green Baize', price: 10000, felt: 'emerald' },
      { id: 'midnight', name: 'Royal Midnight Blue Velvet', price: 25000, felt: 'midnight' },
    ];
  });

  // 5. Game Rooms & Rewards Config
  const [rewardSettings, setRewardSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('pool_reward_settings');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      dailySpinMax: 50000,
      streakBonusPerDay: 1000,
      referralBonus: 10000,
      adminFeePercent: 5,
    };
  });

  // Persist changes to localStorage instantly
  useEffect(() => {
    try {
      localStorage.setItem('pool_users_catalog', JSON.stringify(usersList));
      localStorage.setItem('pool_cues_catalog', JSON.stringify(cues));
      localStorage.setItem('pool_arenas_catalog', JSON.stringify(arenas));
      localStorage.setItem('pool_tables_catalog', JSON.stringify(tables));
      localStorage.setItem('pool_reward_settings', JSON.stringify(rewardSettings));
    } catch {}
  }, [usersList, cues, arenas, tables, rewardSettings]);

  const SUPER_ADMIN_EMAIL = 'hassan.ali62313@gmail.com';
  const isSuperAdmin = userEmail.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

  if (!isSuperAdmin) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none">
        <div className="relative w-full max-w-md p-8 rounded-3xl border border-red-500/30 bg-[#F0FDF4] shadow-2xl text-center space-y-4">
          <Lock className="w-12 h-12 mx-auto text-red-600" />
          <h3 className="text-xl font-serif font-bold text-red-600">Access Denied</h3>
          <p className="text-xs text-neutral-700 leading-relaxed">
            Your email (<strong className="text-[#1F1A17]">{userEmail}</strong>) is not authorized for Super Admin privileges.
          </p>
          <button
            onClick={onLogout}
            className="w-full py-3 bg-red-600 text-white text-xs font-semibold rounded-xl hover:bg-red-700 shadow-md"
          >
            Switch Account / Log In Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-black/80 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-7xl h-[92vh] rounded-3xl border border-emerald-500/30 bg-[#F0FDF4] shadow-2xl flex flex-col overflow-hidden text-[#1F1A17] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-5 border-b border-emerald-200 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center font-bold">
              🛡️
            </div>
            <div>
              <h2 className="text-lg font-serif font-bold text-red-600">Universal Super Admin Full Edit & Control Center</h2>
              <p className="text-[11px] text-neutral-500">Super Admin Email: <strong>{userEmail}</strong> (All app data is fully editable)</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={onLogout}
              className="px-4 py-2 border border-neutral-300 bg-white text-neutral-800 text-xs font-semibold rounded-xl hover:bg-neutral-100 flex items-center gap-2 shadow-sm"
            >
              <LogOut className="w-3.5 h-3.5 text-red-600" />
              <span>Switch Account / Logout</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 transition-colors shadow-md"
            >
              Close Dashboard
            </button>
          </div>
        </div>

        {/* Content Body with Tabs */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Sidebar Tabs */}
          <div className="w-full md:w-64 p-4 border-r border-emerald-200 bg-white/80 space-y-2 flex flex-row md:flex-col overflow-x-auto shrink-0">
            {[
              { id: 'users', label: 'Users & Accounts', icon: Users },
              { id: 'cues', label: 'Cue Sticks Catalog', icon: Activity },
              { id: 'arenas', label: 'Countries & Arenas', icon: Globe },
              { id: 'tables', label: 'Pool Tables Catalog', icon: Trophy },
              { id: 'rooms', label: 'Game Rooms & Rewards', icon: DollarSign },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-semibold transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-red-600 text-white shadow-md' : 'text-neutral-700 hover:bg-emerald-100/60'}`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Main Area */}
          <div className="flex-1 p-6 md:p-8 overflow-y-auto space-y-6 bg-[#F0FDF4]">
            
            {/* 1. Users & Accounts */}
            {activeTab === 'users' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-serif font-bold text-[#1F1A17]">Users, Wallets, VIP & Ranking Tiers</h3>
                    <p className="text-xs text-neutral-500">Edit any user's name, email, credits, VIP membership, ranking tier, or block/unblock.</p>
                  </div>
                  <button
                    onClick={() => {
                      const name = prompt('Enter player name:');
                      if (!name) return;
                      const email = prompt('Enter player email:');
                      if (!email) return;
                      const newUser = {
                        id: Date.now().toString(),
                        name,
                        email,
                        role: 'Player',
                        vip: false,
                        tier: 'Bronze 🥉',
                        balance: 10000,
                        blocked: false,
                      };
                      setUsersList([...usersList, newUser]);
                    }}
                    className="px-4 py-2.5 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 shadow-sm flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New User</span>
                  </button>
                </div>

                <div className="border border-emerald-200 rounded-2xl overflow-hidden bg-white shadow-sm">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F0FDF4] border-b border-emerald-200 text-neutral-700 font-mono">
                        <th className="p-4">Name / Email</th>
                        <th className="p-4">Role & VIP</th>
                        <th className="p-4">Ranking Tier</th>
                        <th className="p-4">Balance (Credits)</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-100">
                      {usersList.map((u: any) => (
                        <tr key={u.id} className="hover:bg-emerald-50/50">
                          <td className="p-4">
                            <div className="font-bold text-[#1F1A17]">{u.name}</div>
                            <div className="text-neutral-500 font-mono text-[11px]">{u.email}</div>
                          </td>
                          <td className="p-4 space-x-1">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${u.role === 'Super Admin' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'}`}>{u.role}</span>
                            {u.vip && <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500 text-neutral-950">VIP Elite</span>}
                          </td>
                          <td className="p-4 font-mono font-semibold text-neutral-700">{u.tier}</td>
                          <td className="p-4 font-mono font-bold text-emerald-700">{u.balance.toLocaleString()} Cr</td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${u.blocked ? 'bg-red-600 text-white' : 'bg-emerald-100 text-emerald-800'}`}>
                              {u.blocked ? 'BLOCKED' : 'Active'}
                            </span>
                          </td>
                          <td className="p-4 text-right space-x-2">
                            <button
                              onClick={() => {
                                const newBal = prompt(`Edit credits for ${u.name}:`, u.balance.toString());
                                if (newBal !== null) {
                                  const val = parseInt(newBal) || u.balance;
                                  setUsersList(usersList.map((item: any) => item.id === u.id ? { ...item, balance: val } : item));
                                  if (u.email === userEmail) onUpdateCredits(val);
                                }
                              }}
                              className="px-3 py-1 bg-emerald-600 text-white font-semibold rounded-lg text-[11px] hover:bg-emerald-700 shadow-sm"
                            >
                              Edit Balance
                            </button>
                            <button
                              onClick={() => {
                                const nextVip = !u.vip;
                                setUsersList(usersList.map((item: any) => item.id === u.id ? { ...item, vip: nextVip } : item));
                              }}
                              className="px-3 py-1 bg-amber-500 text-neutral-950 font-semibold rounded-lg text-[11px] hover:bg-amber-400 shadow-sm"
                            >
                              {u.vip ? 'Revoke VIP' : 'Grant VIP'}
                            </button>
                            <button
                              onClick={() => {
                                const nextBlocked = !u.blocked;
                                setUsersList(usersList.map((item: any) => item.id === u.id ? { ...item, blocked: nextBlocked } : item));
                                try {
                                  const currentBlocked = JSON.parse(localStorage.getItem('pool_blocked_emails') || '[]');
                                  const updated = nextBlocked ? [...currentBlocked, u.email.toLowerCase()] : currentBlocked.filter((e: string) => e !== u.email.toLowerCase());
                                  localStorage.setItem('pool_blocked_emails', JSON.stringify(updated));
                                } catch {}
                              }}
                              className={`px-3 py-1 text-white font-semibold rounded-lg text-[11px] shadow-sm ${u.blocked ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'}`}
                            >
                              {u.blocked ? 'Unblock' : 'Block'}
                            </button>
                            <button
                              onClick={() => setUsersList(usersList.filter((item: any) => item.id !== u.id))}
                              className="text-red-600 hover:text-red-800 p-1"
                              title="Delete User"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 2. Cue Sticks Catalog */}
            {activeTab === 'cues' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-serif font-bold text-[#1F1A17]">Cue Sticks Catalog & Stat Control</h3>
                    <p className="text-xs text-neutral-500">Add, edit prices, Power, Aim, Spin, or delete cue sticks.</p>
                  </div>
                  <button
                    onClick={() => {
                      const name = prompt('Enter Cue Stick Name:');
                      if (!name) return;
                      const price = parseInt(prompt('Enter Price (Credits):', '10000') || '10000');
                      const newCue = {
                        id: 'cue_' + Date.now(),
                        name,
                        price,
                        power: 7,
                        aim: 7,
                        spin: 7,
                        available: true,
                      };
                      setCues([...cues, newCue]);
                    }}
                    className="px-4 py-2.5 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 shadow-sm flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Cue Stick</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cues.map((cue: any) => (
                    <div key={cue.id} className="p-5 rounded-2xl border border-emerald-200 bg-white space-y-3 shadow-sm flex flex-col justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <strong className="text-sm font-serif font-bold text-[#1F1A17]">{cue.name}</strong>
                          <span className="text-xs font-mono font-bold text-red-600">{cue.price === 0 ? 'Free' : `${cue.price.toLocaleString()} Cr`}</span>
                        </div>
                        <div className="flex gap-4 text-xs font-mono text-neutral-600 pt-1">
                          <span>Power: <strong>{cue.power}</strong></span>
                          <span>Aim: <strong>{cue.aim}</strong></span>
                          <span>Spin: <strong>{cue.spin}</strong></span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-emerald-100">
                        <button
                          onClick={() => {
                            const newName = prompt('Edit Cue Name:', cue.name);
                            if (!newName) return;
                            const newPrice = parseInt(prompt('Edit Price:', cue.price.toString()) || cue.price.toString());
                            setCues(cues.map((c: any) => c.id === cue.id ? { ...c, name: newName, price: newPrice } : c));
                          }}
                          className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 shadow-sm"
                        >
                          Edit Details
                        </button>
                        <button
                          onClick={() => setCues(cues.filter((c: any) => c.id !== cue.id))}
                          className="text-red-600 hover:text-red-800 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. Countries & Arenas */}
            {activeTab === 'arenas' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-serif font-bold text-[#1F1A17]">Countries & Match Arenas Control</h3>
                    <p className="text-xs text-neutral-500">Add, edit entry fees, prize pools, or delete country arenas.</p>
                  </div>
                  <button
                    onClick={() => {
                      const country = prompt('Enter Country Name (e.g. France):');
                      if (!country) return;
                      const flag = prompt('Enter Country Flag Emoji (e.g. 🇫🇷):', '🇫🇷') || '🇫🇷';
                      const name = prompt('Enter Lounge / Arena Name:', 'Paris Grand Cue Club') || 'Paris Grand Cue Club';
                      const entry = parseInt(prompt('Enter Entry Fee (Credits):', '5000') || '5000');
                      const prize = entry * 1.9;
                      const newArena = {
                        id: 'arena_' + Date.now(),
                        country,
                        flag,
                        name,
                        entry,
                        prize,
                        active: true,
                      };
                      setArenas([...arenas, newArena]);
                    }}
                    className="px-4 py-2.5 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 shadow-sm flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Country Arena</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {arenas.map((arena: any) => (
                    <div key={arena.id} className="p-5 rounded-2xl border border-emerald-200 bg-white space-y-3 shadow-sm flex flex-col justify-between">
                      <div className="flex items-center gap-4">
                        <span className="text-3xl">{arena.flag}</span>
                        <div className="space-y-0.5 flex-1">
                          <strong className="text-sm font-serif font-bold text-[#1F1A17]">{arena.name}</strong>
                          <div className="text-xs text-neutral-600 font-mono">
                            Entry: <strong className="text-red-600">{arena.entry.toLocaleString()} Cr</strong> · Prize: <strong className="text-emerald-700">{arena.prize.toLocaleString()} Cr</strong>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-emerald-100">
                        <button
                          onClick={() => {
                            const newEntry = parseInt(prompt('Edit Entry Fee:', arena.entry.toString()) || arena.entry.toString());
                            const newPrize = parseInt(prompt('Edit Prize Pool:', arena.prize.toString()) || arena.prize.toString());
                            setArenas(arenas.map((a: any) => a.id === arena.id ? { ...a, entry: newEntry, prize: newPrize } : a));
                          }}
                          className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 shadow-sm"
                        >
                          Edit Stakes
                        </button>
                        <button
                          onClick={() => setArenas(arenas.filter((a: any) => a.id !== arena.id))}
                          className="text-red-600 hover:text-red-800 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Pool Tables Catalog */}
            {activeTab === 'tables' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-serif font-bold text-[#1F1A17]">Pool Table Felts Catalog</h3>
                    <p className="text-xs text-neutral-500">Add, edit, or delete pool table designs and felt colors.</p>
                  </div>
                  <button
                    onClick={() => {
                      const name = prompt('Enter Table Design Name:');
                      if (!name) return;
                      const price = parseInt(prompt('Enter Unlock Price (Credits):', '15000') || '15000');
                      const newTable = {
                        id: 'table_' + Date.now(),
                        name,
                        price,
                        felt: 'crimson',
                      };
                      setTables([...tables, newTable]);
                    }}
                    className="px-4 py-2.5 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 shadow-sm flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Table Felt</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {tables.map((t: any) => (
                    <div key={t.id} className="p-5 rounded-2xl border border-emerald-200 bg-white space-y-3 shadow-sm flex flex-col justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <strong className="text-sm font-serif font-bold text-[#1F1A17]">{t.name}</strong>
                          <span className="text-xs font-mono font-bold text-red-600">{t.price === 0 ? 'Free' : `${t.price.toLocaleString()} Cr`}</span>
                        </div>
                        <p className="text-xs text-neutral-500 font-mono">Felt Style: {t.felt.toUpperCase()}</p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-emerald-100">
                        <button
                          onClick={() => {
                            const newName = prompt('Edit Table Name:', t.name);
                            if (!newName) return;
                            const newPrice = parseInt(prompt('Edit Price:', t.price.toString()) || t.price.toString());
                            setTables(tables.map((tbl: any) => tbl.id === t.id ? { ...tbl, name: newName, price: newPrice } : tbl));
                          }}
                          className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 shadow-sm"
                        >
                          Edit Details
                        </button>
                        <button
                          onClick={() => setTables(tables.filter((tbl: any) => tbl.id !== t.id))}
                          className="text-red-600 hover:text-red-800 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. Game Rooms & Rewards */}
            {activeTab === 'rooms' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-serif font-bold text-[#1F1A17]">Game Rooms, Daily Rewards & Referral Settings</h3>
                    <p className="text-xs text-neutral-500">Edit daily spin rewards, referral bonus amounts, and admin fee percentage.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl border border-emerald-200 bg-white space-y-3 shadow-sm">
                    <h4 className="text-sm font-serif font-bold text-[#1F1A17]">Daily Spin Wheel Max Reward</h4>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        value={rewardSettings.dailySpinMax}
                        onChange={(e) => setRewardSettings({ ...rewardSettings, dailySpinMax: parseInt(e.target.value) || 0 })}
                        className="w-full px-3 py-2 rounded-xl border border-emerald-300 font-mono text-sm"
                      />
                      <span className="text-xs font-mono text-neutral-500">Cr</span>
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl border border-emerald-200 bg-white space-y-3 shadow-sm">
                    <h4 className="text-sm font-serif font-bold text-[#1F1A17]">Invite & Earn Referral Bonus</h4>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        value={rewardSettings.referralBonus}
                        onChange={(e) => setRewardSettings({ ...rewardSettings, referralBonus: parseInt(e.target.value) || 0 })}
                        className="w-full px-3 py-2 rounded-xl border border-emerald-300 font-mono text-sm"
                      />
                      <span className="text-xs font-mono text-neutral-500">Cr</span>
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl border border-emerald-200 bg-white space-y-3 shadow-sm">
                    <h4 className="text-sm font-serif font-bold text-[#1F1A17]">Daily Login Streak Multiplier</h4>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        value={rewardSettings.streakBonusPerDay}
                        onChange={(e) => setRewardSettings({ ...rewardSettings, streakBonusPerDay: parseInt(e.target.value) || 0 })}
                        className="w-full px-3 py-2 rounded-xl border border-emerald-300 font-mono text-sm"
                      />
                      <span className="text-xs font-mono text-neutral-500">Cr/day</span>
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl border border-emerald-200 bg-white space-y-3 shadow-sm">
                    <h4 className="text-sm font-serif font-bold text-[#1F1A17]">Admin Platform Fee</h4>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        value={rewardSettings.adminFeePercent}
                        onChange={(e) => setRewardSettings({ ...rewardSettings, adminFeePercent: parseInt(e.target.value) || 0 })}
                        className="w-full px-3 py-2 rounded-xl border border-emerald-300 font-mono text-sm"
                      />
                      <span className="text-xs font-mono text-neutral-500">%</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};
