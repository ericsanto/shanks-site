export function BrandMark({small=false}:{small?:boolean}) {
  return <span className={`brand-mark ${small?"small":""}`} aria-hidden="true"><img src="/shanks-logo.svg" alt="" width="64" height="48"/></span>;
}
