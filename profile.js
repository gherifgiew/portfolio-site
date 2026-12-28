// ==== 你的个人资料（改这里，全站自动更新） ====
// 把 【】 里的占位换成真实信息，保存后重新部署即可。
window.PROFILE = {
  name: "爱摆烂的水豚",
  wechat: "19556956279",
  xianyu: "爱摆烂的水豚",
  xiaohongshu: "爱摆烂的水豚",
  email: "2919634097@qq.com",
  hours: "工作日 12:00–14:00 / 20:00–23:00，周末全天",
  // 留言表单的收件接口（FormSubmit AJAX 端点）。首次有人提交后，
  // 站长邮箱会收到一封激活邮件，点一下激活，之后访客留言就会转发到 email。
  formEndpoint: "https://formsubmit.co/ajax/2919634097@qq.com",
  // 自动接单订单箱：需求在浏览器端加密后投到 ntfy 公共箱，本机接收器用私钥解密、AI 处理、交付物放到 orders/<id>/。
  // publicKey 是公钥（可以公开）；私钥只在站长电脑的 ops-check/order-intake/secret.json 里。
  orderBox: {
    ntfy: "https://ntfy.envs.net",
    topic: "shuitu-orders-03e8dea7db3f08078b1ac58e",
    publicKey: {"kty":"RSA","n":"sX4o02q4k4UPuiWbiyS4JZXL9jhRyPYT8DyhkiGRkTCTBl4LJ5DOS9VecNwN7Zz3qL_kixPHQdEEW8WsSZtIF-8FWPQ9jF7i1_HnS2t8dDPzvZdyGI-KWfbhuaQubps9YFkRC3ugxfUC1CgkcucCRW19m6m-Xtl8X_mGb2tCauSb9ayBHClWs_rOa9lmNzckMxpqeTddD8hs7Pq_HuniNDotJQwm4rsXLxIqswgU3l5e_9bi6sqNDXqXRJ-LC-KN0vnEOp9YVRjJYuHEFPGkMysl27YrWXtH0ZJ8p13RHlwirO0Dx4OgtfqQLI2A-Qi4xoW4qRFF2F5nqvc5l8n8JQ","e":"AQAB","alg":"RSA-OAEP-256","ext":true,"key_ops":["encrypt"]}
  }
};
