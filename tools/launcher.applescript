-- 家のWi-Fiの中だけで、このフォルダをiPadに見せる。「終わる」を押すと止まる。
set here to do shell script "dirname " & quoted form of (POSIX path of (path to me))
set macAddr to do shell script "ipconfig getifaddr en0 || ipconfig getifaddr en1 || true"
if macAddr is "" then
	display dialog "Wi-Fiにつながっていません。つないでから、もう一度開いてください。" buttons {"閉じる"} default button 1 with title "しょうぼうしゃ"
	return
end if
set pid to do shell script "cd " & quoted form of here & " && { /usr/bin/python3 -m http.server 8124 --bind 0.0.0.0 >/dev/null 2>&1 & echo $!; }"
delay 2
try
	do shell script "kill -0 " & pid
on error
	display dialog "始められませんでした。すでに別の画面で動いていないか、確認してください。" buttons {"閉じる"} default button 1 with title "しょうぼうしゃ"
	return
end try
activate
try
	display dialog "iPadのSafariで、このアドレスを開いてください。" & return & return & "http://" & macAddr & ":8124/" & return & return & "遊んでいる間は、この画面を閉じないでください。" buttons {"終わる"} default button 1 with title "しょうぼうしゃ"
end try
do shell script "kill " & pid & " || true"
