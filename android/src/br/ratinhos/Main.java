package br.ratinhos;
import android.app.Activity; import android.os.Bundle; import android.view.View; import android.webkit.*;
import java.io.*; import java.net.*; import java.util.*;
public class Main extends Activity {
 WebView w; static ServerSocket ss;
 final Map<String,String> data=new HashMap<String,String>(); final Map<String,Long> seen=new HashMap<String,Long>();
 volatile String open=null; volatile long openAt=0,scanAt=0; DatagramSocket udp; android.net.wifi.WifiManager.MulticastLock lock;
 final Map<String,String> rooms=new java.util.concurrent.ConcurrentHashMap<String,String>(); final Map<String,Long> roomAt=new java.util.concurrent.ConcurrentHashMap<String,Long>();
 boolean isOpen(){return open!=null&&System.currentTimeMillis()-openAt<3000;}
 void found(String addr,String name){boolean own=false;try{own=NetworkInterface.getByInetAddress(InetAddress.getByName(addr))!=null;}catch(Exception e){}if(!own){rooms.put(addr,name);roomAt.put(addr,System.currentTimeMillis());}}
 void discovery(){try{lock=((android.net.wifi.WifiManager)getApplicationContext().getSystemService(WIFI_SERVICE)).createMulticastLock("ratos");lock.acquire();
  udp=new DatagramSocket(null);udp.setReuseAddress(true);udp.setBroadcast(true);udp.bind(new InetSocketAddress(8081));final DatagramSocket u=udp;
  new Thread(){public void run(){byte[] buf=new byte[256];while(!u.isClosed())try{DatagramPacket p=new DatagramPacket(buf,buf.length);u.receive(p);String m=new String(p.getData(),0,p.getLength(),"UTF-8");if(m.startsWith("RATOS|"))found(p.getAddress().getHostAddress(),m.substring(6));}catch(Exception e){}}}.start();
  new Thread(){public void run(){while(!u.isClosed())try{if(isOpen()){byte[] m=("RATOS|"+open).getBytes("UTF-8");List<InetAddress> to=new ArrayList<InetAddress>();to.add(InetAddress.getByName("255.255.255.255"));
    for(NetworkInterface n:Collections.list(NetworkInterface.getNetworkInterfaces()))for(InterfaceAddress a:n.getInterfaceAddresses())if(a.getBroadcast()!=null)to.add(a.getBroadcast());
    for(InetAddress a:to)try{u.send(new DatagramPacket(m,m.length,a,8081));}catch(Exception e){}}Thread.sleep(800);}catch(Exception e){}}}.start();}catch(Exception e){}}
 // reserva para roteadores que bloqueiam broadcast: testa os endereços da rede
 void scan(){if(System.currentTimeMillis()-scanAt<8000)return;scanAt=System.currentTimeMillis();final String me=ip();if(me.length()==0)return;
  final java.util.concurrent.ExecutorService ex=java.util.concurrent.Executors.newFixedThreadPool(32);final String base=me.substring(0,me.lastIndexOf('.')+1);
  for(int i=1;i<255;i++){final String a=base+i;if(!a.equals(me))ex.execute(new Runnable(){public void run(){Socket s=new Socket();try{s.connect(new InetSocketAddress(a,8080),350);s.setSoTimeout(600);s.getOutputStream().write("GET /who HTTP/1.1\r\n\r\n".getBytes());InputStream in=s.getInputStream();String l;while(line(in).length()>0){}l=new String(line(in).getBytes("ISO-8859-1"),"UTF-8");if(l.startsWith("RATOS|"))found(a,l.substring(6));}catch(Exception e){}finally{try{s.close();}catch(Exception e){}}}});}
  ex.shutdown();}
 public void onDestroy(){super.onDestroy();if(udp!=null)udp.close();if(lock!=null&&lock.isHeld())lock.release();}
 public void onCreate(Bundle b){super.onCreate(b);getWindow().addFlags(128);discovery();try{((android.net.wifi.WifiManager)getApplicationContext().getSystemService(WIFI_SERVICE)).createWifiLock(3,"ratos-jogo").acquire();}catch(Exception e){}
  try{if(ss!=null)ss.close();ss=new ServerSocket();ss.setReuseAddress(true);ss.bind(new InetSocketAddress(8080));
   final ServerSocket s=ss;new Thread(){public void run(){while(!s.isClosed())try{final Socket c=s.accept();new Thread(){public void run(){serve(c);}}.start();}catch(Exception e){}}}.start();}catch(Exception e){}
  w=new WebView(this);w.getSettings().setJavaScriptEnabled(true);w.getSettings().setDomStorageEnabled(true);w.setWebViewClient(new WebViewClient(){public void onReceivedError(WebView v,WebResourceRequest q,WebResourceError e){if(q.isForMainFrame()&&!"127.0.0.1".equals(q.getUrl().getHost()))v.loadUrl("http://127.0.0.1:8080/#erro");}});setContentView(w);w.loadUrl("http://127.0.0.1:8080/");}
 public void onWindowFocusChanged(boolean f){super.onWindowFocusChanged(f);if(f)getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);}
 public void onBackPressed(){w.loadUrl("javascript:window.pauseGame&&pauseGame()");}
 static String ip(){try{for(NetworkInterface n:Collections.list(NetworkInterface.getNetworkInterfaces()))for(InetAddress a:Collections.list(n.getInetAddresses()))if(a instanceof Inet4Address&&a.isSiteLocalAddress()&&(n.getName().startsWith("wlan")||n.getName().startsWith("ap")||n.getName().startsWith("swlan")))return a.getHostAddress();}catch(Exception e){}return "";}
 static String line(InputStream in)throws IOException{StringBuilder s=new StringBuilder();int c;while((c=in.read())>=0&&c!='\n'){if(c!='\r')s.append((char)c);if(s.length()>2000)break;}return s.toString();}
 void serve(Socket c){try{c.setSoTimeout(15000);c.setTcpNoDelay(true);InputStream in=new BufferedInputStream(c.getInputStream());
  String first;while((first=line(in)).length()>0){String[] req=first.split(" ");String h;int len=0;while((h=line(in)).length()>0)if(h.toLowerCase().startsWith("content-length:"))len=Integer.parseInt(h.substring(15).trim());
  String path=req[1],type="text/html; charset=utf-8";byte[] out;
  if(path.startsWith("/p?id=")&&len<8000){byte[] body=new byte[len];new DataInputStream(in).readFully(body);String id=path.substring(6).replaceAll("[^a-z0-9]","");
   StringBuilder r=new StringBuilder("{\"ip\":\""+ip()+"\",\"peers\":[");
   String json=new String(body,"UTF-8");boolean local=c.getInetAddress().isLoopbackAddress();
   if(local&&json.contains("\"open\":true")){java.util.regex.Matcher m=java.util.regex.Pattern.compile("\"name\":\"([^\"\\\\]{1,14})\"").matcher(json);open=m.find()?m.group(1):"Ratinho";openAt=System.currentTimeMillis();if(rooms.isEmpty())scan();}
   if(local){r.insert(1,"\"rooms\":[");int at=10;String sep0="";for(String k:rooms.keySet()){if(System.currentTimeMillis()-roomAt.get(k)>12000){rooms.remove(k);continue;}String item=sep0+"{\"ip\":\""+k+"\",\"name\":\""+rooms.get(k).replaceAll("[\"\\\\\\p{Cntrl}]","")+"\"}";r.insert(at,item);at+=item.length();sep0=",";}r.insert(at,"],");}
   synchronized(data){long now=System.currentTimeMillis();if(data.size()<8||data.containsKey(id)){data.put(id,new String(body,"UTF-8"));seen.put(id,now);}
    Iterator<String> it=data.keySet().iterator();String sep="";while(it.hasNext()){String k=it.next();if(now-seen.get(k)>3000){it.remove();continue;}r.append(sep).append("{\"peer\":\""+k+"\",\"presence\":"+data.get(k)+"}");sep=",";}}
   out=r.append("]}").toString().getBytes("UTF-8");type="application/json";}
  else if(path.equals("/who")){out=((isOpen()?"RATOS|"+open:"")+"\n").getBytes("UTF-8");type="text/plain; charset=utf-8";}
  else{String f=path.equals("/three.js")?"three.js":path.equals("/MeshoptDecoder.js")?"MeshoptDecoder.js":path.equals("/GLTFLoader.js")?"GLTFLoader.js":path.matches("/(Nino|Lila|Coruja)\\.glb")?path.substring(1):"index.html";if(f.endsWith("js"))type="application/javascript";else if(f.endsWith("glb"))type="model/gltf-binary";
   InputStream a=getAssets().open(f);ByteArrayOutputStream o=new ByteArrayOutputStream();byte[] buf=new byte[8192];int n;while((n=a.read(buf))>0)o.write(buf,0,n);out=o.toByteArray();}
  OutputStream os=new BufferedOutputStream(c.getOutputStream(),65536);os.write(("HTTP/1.1 200 OK\r\nContent-Type: "+type+"\r\n"+(path.equals("/who")?"Access-Control-Allow-Origin: *\r\n":"")+"Cache-Control: no-store\r\nContent-Length: "+out.length+"\r\nConnection: keep-alive\r\n\r\n").getBytes());os.write(out);os.flush();}
 }catch(Exception e){}finally{try{c.close();}catch(Exception e){}}}
}
