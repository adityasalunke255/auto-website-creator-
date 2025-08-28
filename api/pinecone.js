module.exports = async function(req,res){
  res.status(400).json({ok:false, error:'Use POST /api/pinecone/upsert or POST /api/pinecone/query'});
}
