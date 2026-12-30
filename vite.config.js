// Never send a preview visitor's browser records to a shared account.
export default {
  define: {
    'import.meta.env.LOCAL_PRACTICE_PREVIEW': JSON.stringify(process.env.VERCEL_ENV === 'preview')
  }
}
