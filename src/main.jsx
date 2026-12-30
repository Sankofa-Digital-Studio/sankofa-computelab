import React,{Suspense,lazy,useEffect,useRef,useState} from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight, Bell, BookOpen, ChartNoAxesColumnIncreasing, ChevronDown, ClipboardList, CloudOff, Database, FlaskConical, Globe, Layers3, LayoutDashboard, LockKeyhole, Monitor, Menu, MessageSquare, Network, Settings2, ShieldCheck, Target, Wifi, X } from 'lucide-react'
import { Dashboard } from './ui'
import { Learning } from './learning'
import { ChallengeLab } from './challenge'
import { Practice, Progress } from './practice'
import { Admin, Assignments, Feedback, Library, Notices } from './college'
import { courses } from './data'
import { commitAttemptRows } from './store'
import { openPracticeStorage } from './practice-storage.js'
import questions from './questions.json'
import { levelQuestions } from './level-practice'
import './style.css'

const N5Gate = lazy(() => import('./N5Gate').then((m) => ({ default: m.N5Gate })))
const Topic1 = lazy(() => import('./Topic1').then((m) => ({ default: m.Topic1 })))
const Topic2 = lazy(() => import('./Topic2').then((m) => ({ default: m.Topic2 })))
const Topic3 = lazy(() => import('./Topic3').then((m) => ({ default: m.Topic3 })))
const Topic4 = lazy(() => import('./Topic4').then((m) => ({ default: m.Topic4 })))
const Topic5 = lazy(() => import('./Topic5').then((m) => ({ default: m.Topic5 })))
const N6ModulesHub = lazy(() => import('./N6ModulesHub').then((m) => ({ default: m.N6ModulesHub })))

const nav = [
  ['overview','Overview',LayoutDashboard],
  ['library','Study Library',BookOpen],
  ['practice','Practice Hub',Target],
  ['challenges','Challenge Lab',FlaskConical],
  ['learning','Mastery Pathway',BookOpen],
  ['n5-gate','N5 Gates 01–06',ShieldCheck],
  ['topic-1','Topic 1 Hub',Layers3],
  ['topic-2','Topic 2 Hub',Network],
  ['topic-3','Topic 3 Hub',Database],
  ['topic-4','Topic 4 Hub',Globe],
  ['topic-5','Topic 5 Hub',LockKeyhole],
  ['n6-hub','N6 Modules 2–5',Layers3],
  ['progress','My Progress',ChartNoAxesColumnIncreasing],
  ['assignments','Assignments',ClipboardList],
  ['feedback','Feedback',MessageSquare],
  ['notices','College Notices',Bell]
]
const valid=new Set([...nav.map(row=>row[0]),'admin'])
const subroute=()=>window.location.hash.split('/')[1]||''
const practiceTab=()=>['questions','flashcards','quiz','mocks','saved'].includes(subroute())?subroute():'questions'
const pageFromHash=()=>{const id=window.location.hash.slice(1).split('/')[0];return valid.has(id)?id:'overview'}
const routeCourse=id=>id==='n5-gate'||/^topic-[1-5]$/.test(id)?'cpn5':id==='n6-hub'?'cpn6':null
const chosenCourse=()=>{try{return courses.some(row=>row.id===localStorage.getItem('sankofa-course'))?localStorage.getItem('sankofa-course'):'cpn6'}catch{return 'cpn6'}}
function App(){
  const [page,setPage]=useState(pageFromHash)
  const [selectedChallenge,setSelectedChallenge]=useState(()=>window.location.hash.split('/')[1]||'')
  const [course,setCourse]=useState(()=>routeCourse(pageFromHash())||chosenCourse())
  const [practiceStorage]=useState(openPracticeStorage)
  const [state,setState]=useState(practiceStorage.state)
  const [saveStatus,setSaveStatus]=useState(practiceStorage.status)
  const saveFailed=!['ready','saved'].includes(saveStatus)
  useEffect(()=>{
    if(!saveFailed) return
    const warn=event=>{event.preventDefault();event.returnValue=true}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[saveFailed])
  const [tab,setTab]=useState(practiceTab)
  const [app,setApp]=useState('')
  const [menu,setMenu]=useState(false)
  const [online,setOnline]=useState(navigator.onLine)
  const [toast,setToast]=useState('')
  const [install,setInstall]=useState(null)
  const toastTimer=useRef()
  const stateRef=useRef(state)
  useEffect(()=>{
    const move=()=>{const next=pageFromHash();const required=routeCourse(next);if(required){setCourse(required);try{localStorage.setItem('sankofa-course',required)}catch{}}setPage(next);if(next==='practice')setTab(practiceTab());setSelectedChallenge(window.location.hash.split('/')[1]||'');setMenu(false);window.scrollTo(0,0)}
    const connection=()=>setOnline(navigator.onLine)
    const request=e=>{e.preventDefault();setInstall(e)}
    const installed=()=>setInstall(null)
    window.addEventListener('hashchange',move); window.addEventListener('online',connection); window.addEventListener('offline',connection);window.addEventListener('beforeinstallprompt',request);window.addEventListener('appinstalled',installed)
    return ()=>{window.removeEventListener('hashchange',move);window.removeEventListener('online',connection);window.removeEventListener('offline',connection);window.removeEventListener('beforeinstallprompt',request);window.removeEventListener('appinstalled',installed);clearTimeout(toastTimer.current)}
  },[])
  useEffect(()=>{document.title=(nav.find(item=>item[0]===page)?.[1]||'Admin Dashboard')+' · Sankofa ComputeLab'},[page])
  function notify(message){setToast(message);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(''),3600)}
  function update(fn){
    const current=stateRef.current
    const next=fn(current)
    if(current===next)return
    stateRef.current=next
    setState(next)
    return persist(next)
  }
  function persist(next) {
    const status=practiceStorage.save(next)
    setSaveStatus(status)
    if(status!=='saved') setToast('')
    return status==='saved'
  }
  function retrySave(){
    setToast('')
    if(persist(stateRef.current)) notify('Practice saved in this browser.')
  }
  function chooseCourse(id){if(!courses.some(row=>row.id===id)||id===course)return;setCourse(id);setApp('');setTab('questions');setSelectedChallenge('');try{localStorage.setItem('sankofa-course',id)}catch{};go('overview')}
  function go(destination){const [id,detail='']=destination.split('/');const required=routeCourse(id);if(required&&required!==course){setCourse(required);setApp('');try{localStorage.setItem('sankofa-course',required)}catch{}}setPage(id);setSelectedChallenge(detail);if(id==='practice'&&detail)setTab(detail);setMenu(false);if(window.location.hash!=='#'+destination)window.location.hash=destination;window.scrollTo(0,0)}
  function chooseChallenge(id){setPage('challenges');setSelectedChallenge(id);window.location.hash='challenges'+(id?'/'+id:'');window.scrollTo(0,0)}
  function openPractice(id,application=''){setTab(id);setApp(application);go('practice/'+id)}
  function commit(rows,runId){
    update(s=>commitAttemptRows(s,rows,runId,new Date().toISOString()))
  }
  const shared={state,update,course,notify,saveStatus,saveFailed}
  const visibleNav=nav.filter(([id])=>!routeCourse(id)||routeCourse(id)===course)
  const groups=[['YOUR LEARNING',['overview','learning','practice','progress']],['COURSE MATERIAL & EXERCISES',['topic-1','topic-2','topic-3','topic-4','topic-5','n6-hub','challenges','n5-gate']],['RESOURCES & SUPPORT',['library','assignments','feedback','notices']]]
  const pages={
    overview:<Dashboard state={state} onNav={go} onPractice={openPractice} questions={[...questions,...levelQuestions]} course={course} setCourse={chooseCourse} courses={courses}/>,
    library:<Library key={course} {...shared} setCourse={chooseCourse}/>,
    practice:<Practice key={course} {...shared} tab={tab} setTab={setTab} app={app} setApp={setApp} commit={commit}/>,
    challenges:<ChallengeLab key={course} {...shared} selected={selectedChallenge} choose={chooseChallenge}/>,
    learning:<Learning key={course + selectedChallenge} initialTab={['diagnose','repair','path'].includes(selectedChallenge)?selectedChallenge:'path'} {...shared} onNav={go}/>,
    'n5-gate':<N5Gate notify={notify} onNav={go}/>,
    'topic-1':<Topic1 notify={notify} onNav={go}/>,
    'topic-2':<Topic2 notify={notify} onNav={go}/>,
    'topic-3':<Topic3 notify={notify} onNav={go}/>,
    'topic-4':<Topic4 notify={notify} onNav={go}/>,
    'topic-5':<Topic5 notify={notify} onNav={go}/>,
    'n6-hub':<N6ModulesHub notify={notify} onNav={go}/>,
    progress:<Progress {...shared} openPractice={openPractice} openChallenge={chooseChallenge}/>,
    assignments:<Assignments {...shared}/>,
    feedback:<Feedback key={course} {...shared} selected={selectedChallenge}/>,
    notices:<Notices {...shared}/>,
    admin:<Admin {...shared} leave={()=>go('overview')}/>
  }
  return <div className="shell">
    <a className="skip" href="#main-content" onClick={e=>{e.preventDefault();document.getElementById('main-content').focus()}}>Skip to content</a>
    {menu&&<button className="overlay" aria-label="Close navigation" onClick={()=>setMenu(false)}/>}
    <aside className={'sidebar '+(menu?'visible':'')}>
      <a href="#overview" className="brand" onClick={()=>go('overview')}><span className="brand-mark"><Monitor size={21} strokeWidth={2}/></span><span>ComputeLab <small>Sankofa · Computer Practice</small></span></a>
      <button className="icon-button close-menu" aria-label="Close navigation" onClick={()=>setMenu(false)}><X size={21}/></button>
      <div className="nav-label">{courses.find(row=>row.id===course)?.title}</div>
      <nav aria-label="Main navigation">{groups.map(([label,ids])=><React.Fragment key={label}><div className="nav-label">{label}</div>{ids.map(id=>visibleNav.find(row=>row[0]===id)).filter(Boolean).map(([id,label,Icon])=><a key={id} href={'#'+id} className={id===page?'active':''} aria-current={id===page?'page':undefined} onClick={()=>go(id)}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></a>)}</React.Fragment>)}</nav>
      <div className="sidebar-footer">{install&&<button className="btn outline install" onClick={async()=>{await install.prompt();setInstall(null)}}>Install ComputeLab</button>}<a href="#admin" className={'admin-link '+(page==='admin'?'active':'')} aria-current={page==='admin'?'page':undefined} onClick={()=>go('admin')}><Settings2 size={18}/> Lecturer console <ArrowUpRight size={15}/></a><p>{saveFailed?'Practice save unconfirmed':saveStatus==='saved'?'Practice saved in this browser':'Browser-local practice'}</p></div>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <div className="top-left"><button className="icon-button menu-button" aria-expanded={menu} aria-label="Open navigation" onClick={()=>setMenu(true)}><Menu size={23}/></button><span className="top-crumb">{nav.find(item=>item[0]===page)?.[1]||'Lecturer Console'}</span><span className="mobile-brand">Sankofa ComputeLab</span></div>
        <div className="top-right"><span className={'status '+(!online?'offline':'')}>{online?<Wifi size={15}/>:<CloudOff size={15}/>} <span>{online?'Online':'Offline'}</span></span><a href="#notices" className="icon-button top-bell" aria-label="College notices" onClick={()=>go('notices')}><Bell size={19}/></a><label className="course-switch"><span className="avatar">{courses.find(row=>row.id===course)?.code}</span><select aria-label="Active course shortcut" value={course} onChange={e=>chooseCourse(e.target.value)}>{courses.map(row=><option key={row.id} value={row.id}>{row.title}</option>)}</select><ChevronDown size={14}/></label></div>
      </header>
      <main id="main-content" tabIndex={-1}>
        {import.meta.env.LOCAL_PRACTICE_PREVIEW&&<p className="learning-note">Local practice preview · Use sample work only. Shared records and lecturer delivery are off.</p>}
        {saveFailed&&<section className="practice-warning" role="alert">
          <span>{saveStatus==='conflict'?'Another tab changed your practice. Keep this tab open and copy your changes before reloading.':
            saveStatus==='invalid'?'The saved record could not be read. It has been preserved. Copy your work before leaving.':
            'Practice changes may be lost. Keep this tab open and retry after checking browser storage.'}</span>
          {!['invalid','conflict'].includes(saveStatus)&&<button className="btn outline" onClick={retrySave}>Retry save</button>}
        </section>}
        <Suspense fallback={<div className="card padded">Loading workspace…</div>}>{(!routeCourse(page)||routeCourse(page)===course)?pages[page]:pages.overview}</Suspense></main>
    </div>
    <nav className="bottom-nav" aria-label="Quick navigation">{['overview','learning','practice','progress'].map(id=>visibleNav.find(row=>row[0]===id)).map(([id,label,Icon])=><a key={id} href={'#'+id} className={page===id?'active':''} aria-current={page===id?'page':undefined} onClick={()=>go(id)}><Icon size={19}/><span>{{overview:'Home',learning:'Learn',library:'Library',practice:'Practice',challenges:'Lab',progress:'Progress'}[id]}</span></a>)}<button onClick={()=>setMenu(true)} aria-label="More pages"><Menu size={19}/><span>More</span></button></nav>
    {toast&&!saveFailed&&<div className="toast" role="status">{toast}</div>}
  </div>
}
if(import.meta.env.PROD&&'serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))
createRoot(document.getElementById('root')).render(<App/>)
