import React, { useState } from 'react';
import { X, DollarSign, Smartphone, Building2, CheckCircle2 } from 'lucide-react';

interface CashExchangeModalProps {
  credits: number;
  onUpdateCredits: (newCredits: number) => void;
  onClose: () => void;
}

export const CashExchangeModal: React.FC<CashExchangeModalProps> = ({
  credits,
  onUpdateCredits,
  onClose,
}) => {
  const [tab, setTab] = useState<'withdraw' | 'deposit'>('withdraw');
  const [method, setMethod] = useState<'jazzcash' | 'easypaisa' | 'bank'>('jazzcash');
  const [amount, setAmount] = useState<string>('10000');
  const [accountNo, setAccountNo] = useState<string>('');
  const [success, setSuccess] = useState<string | null>(null);

  const exchangeRate = 1000; // 1,000 credits = $1.00 / PKR 280

  const handleAction = () => {
    const num = parseInt(amount) || 0;
    if (tab === 'withdraw') {
      if (num > credits) {
        alert('Insufficient credits for this withdrawal amount.');
        return;
      }
      if (!accountNo.trim()) {
        alert('Please enter your account or phone number.');
        return;
      }
      onUpdateCredits(credits - num);
      setSuccess(`Successfully requested cash out of ${(num / exchangeRate).toFixed(2)} USD via ${method.toUpperCase()} to ${accountNo}! Processing within 2 hours.`);
    } else {
      if (num <= 0) {
        alert('Please enter a valid deposit amount.');
        return;
      }
      onUpdateCredits(credits + num);
      setSuccess(`Successfully deposited ${num.toLocaleString()} Credits via ${method.toUpperCase()}!`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-lg p-8 rounded-3xl border border-neutral-200 bg-white shadow-2xl space-y-6 text-[#1F1A17] animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-[#9E1B24]">Real-Money Cash & Coin Exchange</h2>
            <p className="text-xs text-neutral-500">Convert credits to cash or top up via local payment gateways.</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full border border-neutral-200 hover:bg-neutral-100 text-neutral-500 hover:text-[#1F1A17] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {success ? (
          <div className="py-8 text-center space-y-4">
            <CheckCircle2 className="w-16 h-16 mx-auto text-emerald-600" />
            <h3 className="text-lg font-serif font-bold text-[#1F1A17]">Transaction Initiated</h3>
            <p className="text-xs text-neutral-600 max-w-sm mx-auto leading-relaxed">{success}</p>
            <button
              onClick={() => { setSuccess(null); onClose(); }}
              className="px-6 py-2.5 bg-[#9E1B24] text-white text-xs font-semibold rounded-xl"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Tab switch */}
            <div className="flex rounded-xl bg-[#FAF6F0] p-1 border border-neutral-200">
              <button
                onClick={() => setTab('withdraw')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${tab === 'withdraw' ? 'bg-[#9E1B24] text-white shadow' : 'text-neutral-600 hover:text-[#1F1A17]'}`}
              >
                Withdraw Cash
              </button>
              <button
                onClick={() => setTab('deposit')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${tab === 'deposit' ? 'bg-[#9E1B24] text-white shadow' : 'text-neutral-600 hover:text-[#1F1A17]'}`}
              >
                Deposit Credits
              </button>
            </div>

            {/* Payment Gateway */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-neutral-500">Select Payment Method</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'jazzcash', name: 'JazzCash', icon: Smartphone },
                  { id: 'easypaisa', name: 'EasyPaisa', icon: Smartphone },
                  { id: 'bank', name: 'Bank Transfer', icon: Building2 },
                ].map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setMethod(m.id as 'jazzcash' | 'easypaisa' | 'bank')}
                      className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-medium transition-all ${method === m.id ? 'border-[#9E1B24] bg-[#9E1B24]/10 text-[#9E1B24]' : 'border-neutral-200 bg-[#FAF6F0] text-neutral-700 hover:border-neutral-300'}`}
                    >
                      <Icon className="w-5 h-5 mb-1 text-[#9E1B24]" />
                      <span>{m.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Amount */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-neutral-500">Amount (Credits)</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 bg-[#FAF6F0] text-[#1F1A17] text-sm focus:outline-none focus:border-[#9E1B24]"
              />
              <p className="text-[11px] text-neutral-500">
                Equivalent Value: <strong className="text-[#9E1B24]">${((parseInt(amount) || 0) / exchangeRate).toFixed(2)} USD</strong> (1,000 Credits = $1.00)
              </p>
            </div>

            {/* Account / Phone */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-neutral-500">
                {method === 'bank' ? 'Bank Account / IBAN Number' : 'Mobile Account Number (03XX-XXXXXXX)'}
              </label>
              <input
                type="text"
                value={accountNo}
                onChange={(e) => setAccountNo(e.target.value)}
                placeholder={method === 'bank' ? 'PKXX-XXXX-XXXXXXXX' : '03001234567'}
                className="w-full px-4 py-2.5 rounded-xl border border-neutral-200 bg-[#FAF6F0] text-[#1F1A17] text-sm focus:outline-none focus:border-[#9E1B24]"
              />
            </div>

            <button
              onClick={handleAction}
              className="w-full py-3.5 text-xs font-semibold tracking-wider uppercase text-white bg-[#9E1B24] rounded-xl hover:bg-[#831818] transition-all shadow-lg shadow-red-900/20"
            >
              {tab === 'withdraw' ? 'Confirm Cash Out' : 'Confirm Deposit'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
