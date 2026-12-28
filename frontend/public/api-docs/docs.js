SwaggerUIBundle({url:'./openapi.json',dom_id:'#swagger-ui',validatorUrl:null,queryConfigEnabled:false,requestInterceptor:req=>{req.headers['X-Finora']='1';return req}})
