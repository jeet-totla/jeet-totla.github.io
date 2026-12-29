// All of the site's content. Order is bottom of the tree (oldest) to top (newest).
// v: a company Jeet co-founded or launched (drawn as a bigger limb). num/cap: the headline figure.
export const years = [
 { y:2021, c:[70,120,255], line:'First internships, while still at school.', items:[
  { id:'nextgenius', t:'The Next Genius Foundation', r:'Research intern', x:'Interviewed scholars and researched colleges for students applying abroad.' },
  { id:'comet', t:'Comet', r:'Product development intern', x:'Worked on UI and UX, and researched US colleges for the product.', num:'150', cap:'US colleges researched' } ]},
 { y:2022, c:[40,225,205], line:'Two scholarships, and a month of science in Egypt.', items:[
  { id:'brig', t:'UC San Diego BRIG', r:'BRIG Scholar, full scholarship', x:'One of three scholars chosen from more than 1,000 applicants.', num:'3 of 1,000+', cap:'selected' },
  { id:'bp', t:'AFS Global STEM Academy', r:'bp Scholar, Egypt', x:'One of 30 students picked worldwide for the academy.', num:'30 of 5,000+', cap:'selected' } ]},
 { y:2023, c:[165,105,255], line:'Left school, started university, wrote a book.', items:[
  { id:'book', t:'Understanding Web3', r:'Author', x:'A book on the future of decentralized applications.' },
  { id:'mu20', t:'MU20', r:'Growth and AI analyst intern', x:'Wrote research that shaped the school’s growth and AI work.', num:'25+', cap:'research reports' },
  { id:'natgeo', t:'National Geographic Society and TNC', r:'Research extern', x:'Wrote an 80-page research series, rated 5 out of 5.' },
  { id:'millie', t:'Millie Group', r:'Business development analyst', x:'Researched 500+ investors in support of a funding round.', num:'$700K', cap:'round supported' },
  { id:'harvard', t:'Harvard International Relations Scholars', r:'Scholar', x:'One of 50 students selected globally.' },
  { id:'school', t:'High school', r:'Student of the Year, Deputy Head Boy', x:'Graduated in the top 1% of the class.' },
  { id:'manipal', t:'Manipal University', r:'Diploma, computer science and data science', x:'Stantec Scholar: the first international student on a full scholarship.' } ]},
 { y:2024, c:[255,62,66], line:'Moved to Dubai to learn by building.', items:[
  { id:'civics', t:'Civics Unplugged', r:'Data specialist', x:'Cleaned the organization’s contact records.', num:'7,000+', cap:'records cleaned' },
  { id:'arrayah', t:'Arrayah', r:'Founders associate intern', x:'Scouted founders, builders and creators.', num:'100+', cap:'founders scouted' },
  { id:'annex', t:'Annex Investments', r:'Investment analyst intern', x:'Analyzed four deals for the firm.', num:'$15M+', cap:'across four deals' },
  { id:'visioneers', t:'Mercedes-Benz beVisioneers', r:'Fellow', x:'One of 100 fellows chosen worldwide.' },
  { id:'dubai', t:'University of Europe, Dubai', r:'Study abroad', x:'First term, first country, first venture.' },
  { id:'tetr', t:'TETR College of Business', r:'BSc Management and Technology', x:'Pathfinders Scholar on a full scholarship.' } ]},
 { y:2025, c:[255,146,54], line:'India, Singapore, Malaysia, and a first company.', items:[
  { id:'cdm', t:'CDM Capital', r:'Venture capital intern', x:'Sourced 30+ startups and supported $3M+ in deals.', num:'30+', cap:'startups sourced' },
  { id:'atomic', t:'Atomic Ventures', r:'Founding investment analyst', x:'Built a venture arm from zero.' },
  { id:'culture', t:'TheCulturegram', r:'Research and product intern', x:'Interviewed 30+ founders and turned it into a 50+ page report.' },
  { id:'liva', t:'Liva AI (YC S25)', r:'Operations intern', x:'Reviewed voice data used to train AI models.', num:'400+', cap:'hours reviewed' },
  { id:'afs', t:'AFS Youth Assembly, New York', r:'Award winner, full scholarship', x:'One of 50 selected globally.' },
  { id:'asia', t:'IIT Delhi, NUS and Southampton Malaysia', r:'Study abroad', x:'Three campuses in one year, across India, Singapore and Malaysia.' },
  { id:'servetap', v:1, t:'ServeTap', r:'Creator, launched on Kickstarter', x:'Fully funded almost the moment it went live, and closed at more than twice its goal.', num:'Under 4 min', cap:'to full funding, 200%+ at close' },
  { id:'serve', v:1, t:'Serve Club', r:'Co-founder', x:'A pickleball brand in India: 300+ products sold and 30+ events hosted.', num:'₹700K', cap:'raised' } ]},
 { y:2026, c:[255,222,184], line:'Ghana, New York, and two more companies.', items:[
  { id:'afterquery', t:'AfterQuery (YC W25)', r:'Expert', x:'AI training and evaluation.' },
  { id:'aximon', t:'Aximon.ai', r:'Growth and GTM intern', x:'Built a 357-contact outreach list and cut the cost of enriching it.', num:'70%', cap:'lower enrichment costs' },
  { id:'mfc', t:'Multifaceted Capital', r:'Venture capital intern', x:'Researched the SpaceX IPO, the YC investor ecosystem and fund distributions (DPI).' },
  { id:'jebel', t:'Jebel Advisors', r:'Investor relations intern', x:'Overhauled the CRM and built an AI market-intelligence platform at a Gulf capital advisory.' },
  { id:'cornell', t:'Cornell Tech and Academic City', r:'Study abroad, New York and Ghana', x:'Two terms on two continents.' },
  { id:'revenge', t:'Revenge Capital', r:'AI product and growth intern', x:'Building AI systems and automations for a New York venture firm.' },
  { id:'outboxed', v:1, t:'Outboxed', r:'Co-founder, Ghana', x:'A sponsorship platform for boxing, with 1,000+ lives impacted.', num:'100K+', cap:'people reached' },
  { id:'buffer', v:1, t:'Buffer', r:'Co-founder', x:'Students get paid while their AI thinks. 250+ joined the waitlist.', num:'100K+', cap:'organic views', a:['https://trybuffer.co','trybuffer.co'] } ]},
];
export const lands = [
 ['India','Home. Back in 2025 at IIT Delhi, where Serve Club began.',[255,214,170]],
 ['Egypt','2022. bp Scholar at the AFS Global STEM Academy.',[255,150,60]],
 ['UAE','2024. First TETR term, in Dubai.',[255,62,50]],
 ['Singapore','2025. A term with NUS, and the ServeTap launch.',[255,90,150]],
 ['Malaysia','2025. A term with the University of Southampton.',[170,110,255]],
 ['Ghana','2026. Academic City, and Outboxed.',[90,130,255]],
 ['United States','2026. Cornell Tech in New York, Revenge Capital and Buffer.',[120,235,235]],
];
export const strands = [
 ['Companies','Started with co-founders, from a first idea to paying customers, backers and communities.',['buffer','outboxed','serve','servetap']],
 ['Venture and capital','Sourcing, deal analysis and fund research.',['jebel','mfc','atomic','cdm','annex','millie']],
 ['Growth','Outreach, scouting and research that finds the right people.',['aximon','arrayah','mu20','civics']],
 ['AI and product','Building AI systems, and testing the ones other people build.',['revenge','afterquery','liva','culture','comet']],
];
