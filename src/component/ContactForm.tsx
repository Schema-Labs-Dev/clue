'use client';

import {useState} from 'react';

export default function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: integrate with backend
    console.log('Form submitted:', formData);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col items-start gap-6 md:gap-9 w-full">
      <div className="flex flex-col items-start gap-4 self-stretch">
        <input
          type="text"
          placeholder="Full Name*"
          value={formData.name}
          onChange={(e) => setFormData({...formData, name: e.target.value})}
          className="flex items-start gap-[10px] self-stretch py-3 border-b border-black/10 placeholder:text-black/60 placeholder:text-sm placeholder:font-normal bg-transparent text-black outline-none font-[family-name:var(--font-google-sans)]"
          required
        />
        <div className="flex flex-col sm:flex-row items-start gap-4 self-stretch">
          <input
            type="email"
            placeholder="Email Address*"
            value={formData.email}
            onChange={(e) => setFormData({...formData, email: e.target.value})}
            className="flex-1 py-3 border-b border-black/10 bg-transparent text-black outline-none placeholder:text-black/60 placeholder:text-sm placeholder:font-normal font-[family-name:var(--font-google-sans)] w-full"
            required
          />
          <input
            type="tel"
            placeholder="Phone Number"
            value={formData.phone}
            onChange={(e) => setFormData({...formData, phone: e.target.value})}
            className="flex-1 py-3 border-b border-black/10 bg-transparent text-black outline-none placeholder:text-black/60 placeholder:text-sm placeholder:font-normal font-[family-name:var(--font-google-sans)] w-full"
          />
        </div>
        <div className="flex items-start gap-[10px] py-3 h-[107px] border-b border-black/10 self-stretch">
          <textarea
            placeholder="Your message..."
            value={formData.message}
            onChange={(e) => setFormData({...formData, message: e.target.value})}
            className="flex-1 h-full bg-transparent text-black outline-none placeholder:text-black/60 placeholder:text-sm placeholder:font-normal resize-none font-[family-name:var(--font-google-sans)] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
          />
        </div>
      </div>
      <div className="flex flex-col items-center gap-4 self-stretch">
        <button
          type="submit"
          className="flex px-6 py-4 justify-center items-center gap-1.5 self-stretch rounded-[10px] bg-black text-white text-center font-[family-name:var(--font-google-sans)] text-[14px] font-medium leading-normal uppercase"
        >
          Send Message
        </button>
        <p className="text-black/60 text-center text-[14px] font-normal font-[family-name:var(--font-google-sans)]">
          Alternatively, you can reach us through{' '}
          <a href="mailto:hello@useclue.com" className="text-black text-[14px] font-normal underline">
            hello@useclue.com
          </a>
        </p>
      </div>
    </form>
  );
}
