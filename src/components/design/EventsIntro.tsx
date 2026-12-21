export default function EventsIntro({ eventCount, managed }: { eventCount: number; managed: boolean }) { return <div className="editorial"><section aria-labelledby="eventos-titulo" className="he-810482f0f he-row">
<div className="he-020336aa0 he-sized">
<div className="he-d76576463">
{"EVENTOS Y PRESENTACIONES"}
</div>
<h1 id="eventos-titulo" className="he-274ef8b1e he-h1">
{"Eventos "}
<span className="he-b94561aa1">
{"especiales"}
</span>
</h1>
<p className="he-e462d4522">
{"Descubre las presentaciones, conferencias y eventos donde Marcos Constandse comparte su visión sobre conciencia, espiritualidad y desarrollo humano."}
</p>
<div className="he-b48afcf3c he-row">
<a href="#lista-eventos" className="he-21e3a953a he-row">
{"Ver los eventos\n"}
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
<path d="M6 9l6 6 6-6">

</path>
</svg>
</a>
<span className="he-bbcb556e6">
<span className="he-fa7cf820b">
{eventCount}
</span>
{managed ? (eventCount === 1 ? " EVENTO" : " EVENTOS") : " EVENTOS · CANCÚN, QUINTANA ROO"}
</span>
</div>
</div>
<figure className="he-a7ecf8bf7 he-sized">
<div className="he-0fc1c7b9a">
<img width="580" height="387" src="/design/9f8c10ae4e5f3253977827d80cd05a7c.jpg" alt="Panel de cinco personas sentadas frente a un librero durante una presentación" loading="lazy" className="he-b912be1a7" />
</div>
</figure>
</section></div>; }
