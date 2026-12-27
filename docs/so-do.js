'use strict';
/* Màn hình "Sơ đồ": tương tác giữa các thực phẩm chức năng đang dùng (phương án A, bậc thang).
   Bấm tên chất → sổ tên các loại. Chọn loại → loại đó vào thẳng hàng trong sơ đồ.
   Bấm biểu tượng → bảng thông tin của đúng hai món. Không nhắc giờ, không cảnh báo quá liều.
   Dữ liệu dùng chung với app: S.plans (sản phẩm đang dùng), S.sodo[người] = {ex: loại thêm nhanh, ch: loại đang chọn, sep: cặp đã tách}.
   Mỗi luật phải có nguồn. Cặp chưa có nguồn thì để trống, không đoán. */
window.SD=(()=>{
const LP='https://lpi.oregonstate.edu/mic/',OD='https://ods.od.nih.gov/factsheets/',DO='https://doi.org/',PM='https://pubmed.ncbi.nlm.nih.gov/';
/* Chất có trong sơ đồ: khoá riêng → [tên, khoá NUTR của app, lượng nhỏ nhất (đơn vị của NUTR) để tính là "đang uống"] */
const C={Ca:['Canxi','ca',100],Mg:['Magie','mg',50],Fe:['Sắt','fe',5],Zn:['Kẽm','zn',5],Cu:['Đồng','cu',0],D:['Vitamin D','vitD',0],K:['Vitamin K','vitK',0],C:['Vitamin C','vitC',0],E:['Vitamin E','vitE',0],Om:['Omega-3','om3',0]};
const OF=Object.fromEntries(Object.entries(C).map(([x,v])=>[v[1],x]));
const SL={s:['Sáng, lúc đói','trước ăn sáng, với nước lọc hoặc nước cam'],m:['Bữa sáng','trong bữa ăn'],a:['Bữa trưa','trong bữa ăn'],t:['Bữa tối','trong bữa ăn'],n:['Trước khi ngủ','khoảng 30 đến 60 phút']};
/* Loại: mã → [chất, tên, mẫu nhận trên nhãn, buổi, nhãn cách uống, ghi chú, nguồn] */
const P={
 ca1:['Ca','Canxi cacbonat',/carbonat|cacbonat|uhličitan/i,'a','Cùng bữa ăn','Cần axit dạ dày nên phải uống trong bữa. Nhiều canxi mỗi viên, có thể gây đầy hơi, táo bón.',LP+'minerals/calcium'],
 ca2:['Ca','Canxi citrat',/citr[aá]t/i,'a','Lúc nào cũng được','Đói hay no đều hấp thu được. Hợp người ít axit dạ dày.',LP+'minerals/calcium'],
 ca3:['Ca','Canxi bisglycinat',/glycin/i,'a','Cùng bữa ăn','Chưa thấy nghiên cứu ở người so trực tiếp với loại khác, nên theo lời khuyên chung cho canxi.',LP+'minerals/calcium'],
 ca4:['Ca','Canxi L-threonat',/threon/i,'a','Cùng bữa ăn','Nghiên cứu nhỏ trên 24 người thấy phần threonat hấp thu tốt hơn khi có thức ăn. Chưa chứng minh canxi hấp thu tốt hơn loại khác.',DO+'10.1038/aps.2011.138'],
 mg1:['Mg','Magie bisglycinat',/glycin|chel[aá]t/i,'n','Trước ngủ được','Một nghiên cứu cho uống trước ngủ 30 đến 60 phút thấy ngủ cải thiện ít. Không bắt buộc uống tối.','https://pmc.ncbi.nlm.nih.gov/articles/PMC12412596/'],
 mg2:['Mg','Magie oxit',/oxid|oxit/i,'t','Cùng bữa ăn','Hấp thu kém hơn citrat, dễ gây đi lỏng.',OD+'Magnesium-HealthProfessional/'],
 mg3:['Mg','Magie citrat',/citr[aá]t/i,'t','Cùng bữa ăn','Hấp thu tốt hơn oxit. Dễ đi lỏng, nên tránh sát giờ ngủ.','https://health.clevelandclinic.org/does-magnesium-help-you-sleep'],
 mg4:['Mg','Magie L-threonat',/threon/i,'t','Giờ nào cũng được','Một nghiên cứu 80 người thấy ngủ tốt hơn, nhưng có người của hãng bán tham gia. Chưa so sánh uống sáng với tối.',DO+'10.1016/j.sleepx.2024.100121'],
 mg5:['Mg','Magie malat',/mal[aá]t/i,'t','Cùng bữa ăn','Chưa thấy nghiên cứu nào chỉ ra giờ uống tốt nhất. Uống trong bữa cho dễ chịu bụng.',LP+'minerals/magnesium'],
 fe1:['Fe','Sắt bisglycinat',/glycin/i,'s','Sáng, lúc đói','Ở phụ nữ mang thai, ít khó chịu bụng hơn các loại sắt khác. Tránh cà phê, trà.',DO+'10.1093/nutrit/nuac106'],
 fe2:['Fe','Sắt sulfat',/sulf|sulphat|síran/i,'s','Sáng, lúc đói','Uống với cà phê thì hấp thu giảm khoảng một nửa. Đau bụng thì uống cùng chút đồ ăn.',DO+'10.1002/ajh.26987'],
 zn1:['Zn','Kẽm citrat',/citr[aá]t/i,'t','Đói hoặc bữa nhẹ','Hấp thu khoảng 61%, ngang kẽm gluconat. Buồn nôn thì uống cùng bữa ăn.',DO+'10.3945/jn.113.181487'],
 zn4:['Zn','Kẽm gluconat',/glu[ck]on/i,'t','Đói hoặc bữa nhẹ','Hấp thu khoảng 61%, ngang kẽm citrat. Buồn nôn thì uống cùng bữa ăn.',DO+'10.3945/jn.113.181487'],
 zn2:['Zn','Kẽm oxit',/oxid|oxit/i,'t','Đói hoặc bữa nhẹ','Hấp thu khoảng 50%, kém hơn citrat và gluconat. Vài người gần như không hấp thu.',DO+'10.3945/jn.113.181487'],
 zn3:['Zn','Kẽm picolinat',/pi[ck]olin/i,'t','Đói hoặc bữa nhẹ','Được quảng cáo dễ hấp thu hơn, nhưng ít bằng chứng ở người.',LP+'minerals/zinc'],
 zn5:['Zn','Kẽm bisglycinat',/glycin/i,'t','Đói hoặc bữa nhẹ','Chưa có nghiên cứu nào chứng minh dạng này thoát được việc tranh chỗ hấp thu với khoáng khác.',LP+'minerals/zinc'],
 cu:['Cu','Đồng',null,'a','Cùng bữa ăn','Uống trong bữa cho đỡ buồn nôn. Để khác buổi với kẽm.',LP+'minerals/copper'],
 d3:['D','Vitamin D3',null,'a','Cùng bữa ăn','Tan trong dầu, nên uống trong bữa có chất béo. Uống cùng bữa với canxi được.',OD+'VitaminD-HealthProfessional/'],
 k:['K','Vitamin K',null,'a','Cùng bữa ăn','Tan trong dầu, nên uống trong bữa có chất béo.',LP+'vitamins/vitamin-K'],
 c:['C','Vitamin C',null,'s','Cùng lúc với sắt','Giúp hấp thu sắt. Không dùng sắt thì uống lúc nào cũng được.',DO+'10.1002/ajh.26987'],
 e:['E','Vitamin E',null,'a','Cùng bữa ăn','Tan trong dầu, nên uống trong bữa có chất béo.',LP+'vitamins/vitamin-E'],
 om:['Om','Omega-3',null,'a','Cùng bữa ăn','Uống trong bữa cho dễ chịu bụng, đỡ ợ mùi cá.',OD+'Omega3FattyAcids-HealthProfessional/']};
const TY=x=>Object.keys(P).filter(k=>P[k][0]===x);
/* Nhãn chưa ghi rõ loại, hoặc trộn nhiều loại */
const GEN={Ca:['a','Cùng bữa ăn',LP+'minerals/calcium'],Mg:['t','Cùng bữa ăn',LP+'minerals/magnesium'],Fe:['s','Sáng, lúc đói',LP+'minerals/iron'],Zn:['t','Đói hoặc bữa nhẹ',LP+'minerals/zinc']};
for(const x in GEN){const g=GEN[x],n=C[x][0];
 P[x+'0']=[x,n,null,g[0],g[1],`Nhãn chưa ghi rõ loại ${n.toLowerCase()} nên app dùng lời khuyên chung.`,g[2]];
 P[x+'9']=[x,n,null,g[0],g[1],`Viên này trộn nhiều loại ${n.toLowerCase()} nên app dùng lời khuyên chung.`,g[2]]}
const known=k=>!/[09]$/.test(k);
const GR=[['Canxi',TY('Ca').filter(known)],['Magie',TY('Mg').filter(known)],['Sắt',TY('Fe').filter(known)],['Kẽm',TY('Zn').filter(known)],['Khác',['cu','d3','k','c','e','om']]];
/* Luật từng cặp: [mức, vì sao, cách làm, nguồn, (thêm: tiêu đề, nội dung, nguồn)]. Mức: 3 kháng · 2 để ý · 1 hỗ trợ · 0 không kháng */
const HG='Mốc 2 giờ theo kho kiến thức của app, chưa có nghiên cứu đo riêng.';
const R={
 'Ca|Fe':[3,'Uống cùng lúc thì canxi làm cơ thể lấy được ít sắt hơn. Trong một nghiên cứu, 300 đến 600 mg canxi làm sắt hấp thu trong bữa đó giảm khoảng một nửa.','Uống cách nhau khoảng 2 giờ: sắt buổi sáng lúc đói, canxi bữa trưa. '+HG,DO+'10.1093/ajcn/53.1.112'],
 'Fe|Zn':[3,'Viên sắt từ 25 mg uống cùng kẽm có thể làm cơ thể lấy được ít kẽm hơn.','Uống cách nhau 2 giờ trở lên: sắt buổi sáng, kẽm buổi tối.','https://pmc.ncbi.nlm.nih.gov/articles/PMC2820120/'],
 'Ca|Zn':[3,'Uống cùng lúc, canxi làm cơ thể lấy được ít kẽm hơn. Nghiên cứu trên 9 phụ nữ: viên có 600 mg canxi làm kẽm vào máu giảm khoảng 72 đến 80%. Với canxi trong thức ăn, các nghiên cứu chưa thống nhất.','Uống cách nhau ít nhất 2 giờ: canxi bữa trưa, kẽm buổi tối. '+HG,PM+'8194505/'],
 'Ca|Mg':[3,'Hai chất tranh nhau chỗ hấp thu ở ruột. Uống cùng lúc, cơ thể có thể lấy được ít magie hơn, nhất là khi liều canxi cao. Liều thường ngày thì ảnh hưởng nhỏ hơn, nhiều nghiên cứu không thấy khác biệt.','Uống cách nhau khoảng 2 giờ: canxi bữa trưa, magie buổi tối. '+HG,DO+'10.3945/an.115.008631',['Tỷ lệ nên giữ','Khoảng 2 phần canxi, 1 phần magie, tính cả ngày và cả thức ăn. Khoảng được đề xuất là 1,7 đến 2,6. Đây là tỷ lệ về lượng, giữ đúng tỷ lệ vẫn nên uống tách giờ.',DO+'10.1093/advances/nmaa160']],
 'Cu|Zn':[3,'Kẽm cản đồng. Dùng kẽm liều cao lâu ngày có thể gây thiếu đồng. Ở lượng bình thường thì ảnh hưởng ít.','Uống khác buổi: đồng bữa trưa, kẽm buổi tối. Tách giờ không bù được nếu dùng kẽm liều cao kéo dài.',DO+'10.3390/molecules29133130',['Ở lượng bình thường','Một bài tổng quan ghi kẽm và sắt ít ảnh hưởng tới hấp thu đồng khi ăn uống bình thường.',DO+'10.1093/ajcn/63.5.821']],
 'Mg|Zn':[2,'Kẽm liều rất cao, 142 mg một ngày, làm giảm hấp thu magie. Liều thường dùng thấp hơn nhiều.','Ở liều thường không cần tách.',DO+'10.1080/07315724.1994.10718438'],
 'Cu|Fe':[2,'Sắt và đồng có thể tranh nhau chỗ hấp thu, nhưng mới thấy trên tế bào nuôi trong phòng thí nghiệm. Khi ăn uống bình thường, sắt ít ảnh hưởng tới đồng.','Tiện thì uống khác buổi: sắt buổi sáng, đồng bữa trưa.',DO+'10.1093/ajcn/63.5.821'],
 'Fe|Mg':[2,'Kho kiến thức xếp sắt và magie vào nhóm khoáng tranh nhau chỗ hấp thu. Chưa tìm thấy nghiên cứu ở người đo riêng cặp này.','Sắt buổi sáng lúc đói, magie buổi tối là đã tách sẵn.',''],
 'C|Cu':[2,'Vitamin C 1500 mg một ngày làm giảm một chất mang đồng trong máu, nhưng vẫn trong mức bình thường. Liều 605 mg một ngày thì không làm giảm hấp thu đồng.','Ở liều thường không cần tách.',DO+'10.1093/ajcn/37.4.553',['Ở liều vừa','Nghiên cứu cho uống 605 mg một ngày: hấp thu đồng không đổi.',DO+'10.1093/jn/117.12.2109']],
 'E|K':[2,'Vitamin E liều rất cao, 1000 IU một ngày trong 12 tuần, làm một chỉ số vitamin K xấu đi. Liều thường dùng thấp hơn nhiều.','Ở liều thường không cần tách.',DO+'10.1093/ajcn/80.1.143'],
 'Ca|D':[1,'Vitamin D giúp cơ thể hấp thu canxi.','Uống chung bữa được.',LP+'vitamins/vitamin-D'],
 'C|Fe':[1,'Vitamin C giúp hấp thu sắt. Trong một nghiên cứu, 80 mg vitamin C làm sắt hấp thu thêm khoảng 30%, uống 500 mg không tăng thêm nữa.','Uống cùng lúc, buổi sáng, tránh cà phê và trà.',DO+'10.1002/ajh.26987'],
 'D|Mg':[1,'Vitamin D có thể giúp hấp thu magie thêm một chút.','Dùng chung được.',LP+'minerals/magnesium'],
 'D|K':[1,'Vitamin D giúp tạo ra các protein cần vitamin K để hoạt động. Dùng cả hai có thể tốt cho xương hơn dùng một thứ, nhưng nghiên cứu còn ít.','Uống chung bữa có chất béo được.',DO+'10.1155/2017/7454376'],
 'Ca|K':[1,'Vitamin K cần cho các protein tham gia đưa canxi vào xương.','Uống chung bữa được.',DO+'10.1155/2017/7454376'],
 'C|E':[1,'Vitamin C giúp giữ vitamin E trong máu lâu hơn. Nghiên cứu trên 24 người chỉ thấy rõ ở người hút thuốc.','Dùng chung được.',DO+'10.1016/j.freeradbiomed.2005.10.051'],
 'C|Zn':[0,'Uống từ 500 đến 2000 mg vitamin C cùng 25 mg kẽm, hấp thu kẽm không thay đổi.','Uống chung hay riêng đều được.',DO+'10.1093/ajcn/32.12.2495'],
 'D|Fe':[0,'Gộp 14 thử nghiệm, uống vitamin D không làm thay đổi lượng máu (hemoglobin) và sắt dự trữ (ferritin).','Dùng chung được. Hai món thường khác buổi: sắt lúc đói, vitamin D trong bữa ăn.',DO+'10.1186/s12937-020-0526-3'],
 'D|Zn':[0,'Chưa thấy nghiên cứu báo hai chất kháng nhau. Một thử nghiệm trên 51 phụ nữ còn thấy kẽm giúp vitamin D trong máu tăng nhẹ.','Dùng chung được.',DO+'10.1016/j.jtemb.2021.126730'],
 'E|Om':[0,'Một nghiên cứu ở phụ nữ mang thai: 650 mg DHA và EPA một ngày không làm thay đổi vitamin E trong máu.','Dùng chung được, uống trong bữa ăn.',DO+'10.1080/10715760500539147'],
 'Cu|Mg':[2,'Một nghiên cứu ở người thấy bổ sung magie làm cơ thể mất đồng qua phân nhiều hơn.','Uống khác buổi: đồng bữa trưa, magie buổi tối.',DO+'10.1007/978-1-4613-0537-8_4'],
 'K|Mg':[2,'Magie oxit làm hỏng vitamin K2 (MK-7) khi trộn chung trong một sản phẩm và để lâu. Đây là thử nghiệm bảo quản, không phải thử trên người.','Tránh viên trộn sẵn K2 với magie oxit. Nghiên cứu chưa thử việc uống hai viên riêng.',DO+'10.3390/molecules24050829',['Theo kho kiến thức của app','Vitamin D3, K2 và magie được ghi là kết hợp tốt cho canxi và xương.','']],
 'Ca|Cu':[0,'120 phụ nữ theo dõi 2 năm: nhóm uống thêm 1500 mg canxi một ngày có đồng trong máu không đổi.','Uống chung bữa trưa được.',PM+'2603586/',['Theo kho kiến thức của app','Kho khuyên uống canxi xa các khoáng khác. Muốn chắc hơn thì uống đồng cách canxi khoảng 2 giờ.','']],
 'C|Ca':[0,'Ở người khoẻ, 1 g vitamin C không làm thay đổi hấp thu canxi.','Dùng chung được.',PM+'3583599/',['Vitamin C liều cao','Nam giới uống viên vitamin C từ 1000 mg một ngày có liên quan tới sỏi thận nhiều hơn. Ở nữ thì không thấy.',DO+'10.1053/j.ajkd.2015.09.005']],
 'Ca|E':[0,'Trẻ em uống nước cam có cả canxi và vitamin E trong 12 tuần: vitamin E trong máu vẫn tăng.','Dùng chung được, uống trong bữa ăn.',DO+'10.1016/j.jand.2013.07.027'],
 'D|E':[0,'Một thử nghiệm trên 45 người viêm da cơ địa: dùng cả hai thì đỡ nhiều hơn dùng một thứ.','Dùng chung được, uống trong bữa có chất béo.',DO+'10.3109/09546630903578566',['Trên tế bào ruột','Trong phòng thí nghiệm, vitamin D, E và K có tranh nhau hấp thu. Chưa thấy điều này ở người.',DO+'10.1016/j.foodchem.2014.09.021']],
 'E|Fe':[0,'Trẻ nhỏ thiếu sắt uống thêm vitamin E trong 8 tuần: sắt dự trữ (ferritin) không kém đi.','Dùng chung được. Hai món thường khác buổi: sắt lúc đói, vitamin E trong bữa ăn.',DO+'10.1097/MPG.0000000000001154'],
 'E|Mg':[0,'Gộp 4 thử nghiệm uống chung: đường và mỡ máu giảm nhẹ. Các thử nghiệm này không đo hấp thu.','Dùng chung được.',DO+'10.1016/j.clnesp.2020.10.021'],
 'D|Om':[0,'Thử nghiệm lớn cho uống cả vitamin D3 và omega-3: vitamin D trong máu vẫn tăng bình thường.','Dùng chung được, uống trong bữa ăn.',DO+'10.1016/j.cct.2019.105854'],
 'K|Om':[0,'Chưa thấy cản nhau ở người, nhưng cũng chưa có nghiên cứu đo thẳng vitamin K. Ở chuột, dầu cá liều cao làm giảm yếu tố đông máu cần vitamin K.','Dùng chung được, uống trong bữa ăn.',DO+'10.1016/s0764-4469(98)80306-5',['Về chảy máu','Gộp thử nghiệm trên hơn 120.000 người: omega-3 không làm tăng chảy máu, trừ EPA tinh khiết liều cao tăng nhẹ.',DO+'10.1161/JAHA.123.032390']],
 'Ca|Om':[0,'Thử nghiệm nhỏ trên 65 phụ nữ lớn tuổi dùng canxi cùng dầu trộn EPA và GLA: mật độ xương tốt hơn nhóm giả dược. Bằng chứng còn yếu.','Dùng chung bữa được.',DO+'10.1007/BF03339885'],
 'Fe|Om':[0,'Trẻ thiếu sắt dùng cả hai: omega-3 làm bớt phần ốm đường hô hấp do sắt. Chưa thấy cản hấp thu.','Dùng chung được. Hai món thường khác buổi: sắt lúc đói, omega-3 trong bữa ăn.',DO+'10.3945/ajcn.113.081208',['Khi trẻ thiếu máu','Trẻ thiếu máu chỉ uống omega-3 mà không có sắt thì trí nhớ kém đi trong một nghiên cứu.',DO+'10.3945/ajcn.112.041004']],
 'Om|Zn':[0,'60 trẻ bị hen: dùng chung omega-3, kẽm và vitamin C tốt hơn dùng từng món. Nghiên cứu không đo hấp thu.','Dùng chung được.',DO+'10.1111/j.1651-2227.2008.01213.x'],
 'C|Om':[0,'60 trẻ bị hen: dùng chung omega-3, vitamin C và kẽm tốt hơn dùng từng món. Nghiên cứu không đo hấp thu.','Dùng chung được.',DO+'10.1111/j.1651-2227.2008.01213.x'],
 'Mg|Om':[0,'Ở người đau xơ cơ uống omega-3 trong 8 tuần, tác giả ghi nhận magie trong máu tăng. Bằng chứng còn yếu.','Dùng chung được.',DO+'10.2174/0115733971314334240930043717']};
/* Loại quan hệ: biểu tượng, tên, màu, tiêu đề lý do, tiêu đề cách làm, chú thích */
const T={khang:['⇄','kháng','k3','Vì sao kháng','Cách xử lý','vẫn dùng được, nhưng phải uống tách ra'],y:['i','để ý','k2','Vì sao cần để ý','Cách xử lý','chỉ thành vấn đề khi uống liều cao, hoặc chưa rõ ràng'],h:['+','hỗ trợ','k1','Vì sao hỗ trợ','Cách uống chung','món này giúp món kia'],ok:['–','không kháng','k5','Đã tra được gì','Cách uống chung','đã tra, chưa thấy cản nhau'],no:['?','chưa tra','k0','','','chưa có dữ liệu, không phải là an toàn']},OR=Object.keys(T);
const LV_=['ok','h','y','khang'];
const Q=s=>document.querySelector(s),nb=t=>esc(t).replace(/-/g,'\u2011');
const key=(a,b)=>[a,b].sort().join('|'),kind=(a,b)=>{const r=R[key(a,b)];return r?LV_[r[0]]:'no'};
const cap=t=>t[0].toUpperCase()+t.slice(1),low=t=>/^(Vitamin|Omega)/.test(t)||!/^(Canxi|Magie|Sắt|Kẽm|Đồng)/.test(t)?t:t[0].toLowerCase()+t.slice(1);
const cut=(t,n)=>{t=String(t);return t.length>n?t.slice(0,n-1).trim()+'…':t};
let opn='',hi='',cur='',bk=null,to=0,skip=0,IT=[],OTH=[],TINY=[];

/* ---------- Người đang xem và danh sách đang dùng ---------- */
/* Chưa có ai trong Gia đình thì vẫn dùng được, danh sách thuộc về người '' ("Của tôi") */
const people=()=>{const l=visMembers(),own=S.plans.some(p=>p.memberId==='')||(((S.sodo||{})['']||{}).ex||[]).length;return own&&l.length?[{id:'',name:'Của tôi'},...l]:l};
function who(){const l=people(),w=(S.settings||{}).sdWho;return l.some(m=>m.id===w)?w:l.length?l[0].id:''}
function st(mid){S.sodo=S.sodo||{};const o=S.sodo[mid]=S.sodo[mid]||{};o.ex=o.ex||[];o.ch=o.ch||{};o.sep=o.sep||{};return o}
/* Rút các chất của sơ đồ từ một sản phẩm: {chất: mã loại}. Lượng quá nhỏ thì bỏ qua và ghi lại vào tiny. */
function parse(pr,tiny){
  const by={};
  for(const g of pr.ingredients||[]){const x=OF[nutrKey(g)];if(!x)continue;(by[x]=by[x]||[]).push(g)}
  const ing={},xs=Object.keys(by);
  for(const x of xs){const v=by[x].map(g=>toUnit(g.amount,String(g.unit||'').replace(/ .*/,''),NUTR[C[x][1]].u,C[x][1])),sum=v.some(a=>a==null)?null:v.reduce((a,b)=>a+b,0);
    if(C[x][2]&&sum!=null&&sum>0&&sum<C[x][2]){if(tiny)tiny.push(`${low(C[x][0])} ${fmt(sum)} ${NUTR[C[x][1]].u} trong ${pr.name}`);continue}
    if(!GEN[x]){ing[x]=TY(x)[0];continue}
    const tx=by[x].map(g=>(g.name||'')+' '+(g.form||'')).join(' ');
    let hit=TY(x).filter(k=>P[k][2]&&P[k][2].test(tx));
    if(!hit.length&&xs.length===1)hit=TY(x).filter(k=>P[k][2]&&P[k][2].test(pr.name||''));
    ing[x]=hit.length===1?hit[0]:hit.length?x+'9':x+'0'}
  return ing}
/* Tên các chất đang dùng mà sơ đồ chưa có */
function others(mid){const s=new Set();
  for(const p of activePlans(mid,today()))for(const g of byId(S.products,p.productId).ingredients||[]){const k=substKeyOf(g);if(!OF[k]&&g.name)s.add(canonName(g,k))}
  return [...s]}
function items(mid,tiny){
  const l=[],seen=new Set();
  for(const p of activePlans(mid,today())){if(seen.has(p.productId))continue;seen.add(p.productId);const pr=byId(S.products,p.productId),ing=parse(pr,tiny);
    if(Object.keys(ing).length)l.push({id:'p:'+pr.id,pid:pr.id,name:pr.name,ing})}
  for(const k of st(mid).ex)if(P[k])l.push({id:'t:'+k,name:P[k][1],ing:{[P[k][0]]:k}});
  return l}
const src=x=>IT.filter(i=>i.ing[x]),subs=()=>Object.keys(C).filter(x=>IT.some(i=>i.ing[x]));
const one=i=>Object.keys(i.ing).length===1,plain=(i,x)=>one(i)&&known(i.ing[x]);
/* Loại đang đứng ở hàng của chất x: loại đã chọn, hoặc món duy nhất đang dùng */
const at=x=>{const v=src(x),c=st(who()).ch[x];return v.find(i=>i.id===c)||(v.length===1?v[0]:null)};
const nmR=x=>{const i=at(x);return!i?C[x][0]:plain(i,x)?P[i.ing[x]][1]:norm(i.name).includes(norm(C[x][0]))?cut(i.name,30):`${C[x][0]} (${cut(i.name,24)})`},nm=x=>nb(nmR(x)),nml=x=>nb(low(nmR(x)));
const label=i=>{const x=Object.keys(i.ing)[0];return plain(i,x)?P[i.ing[x]][1]:i.name};
/* Cặp có tách được không: phải có hai món khác nhau */
const canSplit=(a,b)=>src(a).some(i=>src(b).some(j=>j.id!==i.id));
const pairs=()=>{const s=subs();return s.flatMap((a,i)=>s.slice(i+1).map(b=>[a,b,kind(a,b)]))};
const need=()=>pairs().filter(p=>p[2]==='khang'&&canSplit(p[0],p[1])&&!st(who()).sep[key(p[0],p[1])]);
const K=(t,d)=>`<span class="k ${d?'sep':T[t][2]}" aria-hidden="true">${T[t][0]}</span>`;
const link=(u,t)=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`;

/* ---------- Bảng thông tin của hai món ---------- */
function tell(a,b){
  const t=kind(a,b),r=R[key(a,b)],sp=canSplit(a,b),v=[...new Set(src(a).map(i=>i.name))][0];
  const how=!r?'':t==='khang'&&!sp?`Hai chất này nằm chung trong ${nb(v)} nên không tách giờ được. Muốn tách thì phải dùng hai sản phẩm riêng.`:r[2];
  const time=x=>{const i=at(x);if(!i)return`<p class="mute"><b>${nm(x)}:</b> bấm tên trong sơ đồ để chọn loại.</p>`;
    const p=P[i.ing[x]];return one(i)?`<p><b>${nm(x)}:</b> ${low(p[4]).replace(/^./,c=>c.toLowerCase())}. ${p[5]}</p>`:`<p><b>${nm(x)}:</b> viên này có nhiều chất, uống cả viên trong bữa ăn.</p>`};
  const ks=[a,b].filter(at);
  return`<div class="tagk">${K(t)}${cap(T[t][1])}</div>`+(r?`<h4>${T[t][3]}</h4><p>${r[1]}</p><h4>${T[t][4]}</h4><p>${how}</p>${r[4]?`<h4>${r[4][0]}</h4><p>${r[4][1]}</p>`:''}`:'<p style="margin-top:8px">App chưa có dữ liệu cho cặp này, nên chưa biết có kháng hay không.</p>')+
   `<h4>Thời gian uống từng món</h4>${time(a)}${time(b)}`+
   `<div class="src">Nguồn: ${[r&&(r[3]?link(r[3],'tương tác'):'kho kiến thức của app'),r&&r[4]&&(r[4][2]?link(r[4][2],low(r[4][0]).replace(/^./,c=>c.toLowerCase())):'kho kiến thức của app'),...ks.filter(x=>one(at(x))).map(x=>link(P[at(x).ing[x]][6],nml(x)))].filter(Boolean).join(', ')||'chưa có'}</div>`}

/* ---------- Bậc thang ---------- */
function grid(){
  const s=subs();if(!s.length)return'<div class="sd0"><b>Chưa có món nào trong sơ đồ</b><br>Chọn món bạn đang dùng ở phần “Thêm hoặc bỏ sản phẩm” bên dưới.</div>';
  const box=Q('#sd-map'),W=(box?box.clientWidth:340)-128-10,cs=s.length>1?s.slice(0,-1):s,w=Math.max(25,Math.min(40,Math.floor(W/cs.length)-3)),has=pairs(),sep=st(who()).sep;
  const off=(a,b)=>kind(a,b)==='khang'&&(sep[key(a,b)]||!canSplit(a,b));
  const cell=(a,b)=>{const h=a===hi||b===hi?' class="hi"':'';if(a===b)return`<td${h}><span class="me" style="width:${w}px"></span></td>`;
    const t=kind(a,b),d=off(a,b);return`<td${h}><button data-a="${a}" data-b="${b}" class="${d?'sep':T[t][2]}${cur===a+'>'+b?' sel':''}" style="width:${w}px" aria-label="${nm(a)} và ${nml(b)}: ${T[t][1]}${d?(sep[key(a,b)]?', đã tách':', chung một viên'):''}">${t==='no'?'':T[t][0]}</button></td>`};
  const row=(a,i)=>{const v=src(a),m=v.length>1,k=at(a);
    return`<tr><th scope="row" class="${a===hi?'pk':''}"><button class="nm" data-x="${a}" ${m?`aria-expanded="${opn===a}"`:`aria-pressed="${a===hi}"`}>${m?'<i></i>':'<s></s>'}<span>${nm(a)}</span></button></th>${cs.slice(0,i+1).map(b=>cell(a,b)).join('')}</tr>`+
     (opn===a?`<tr class="ex"><td colspan="${cs.length+1}"><div class="exb" style="max-width:${(box?box.clientWidth:340)-20}px">${v.map(q=>{const pl=plain(q,a);return`<button data-r="${esc(q.id)}" data-n="${a}" aria-pressed="${k===q}"><span>${pl?nb(P[q.ing[a]][1]):nb(q.name)}${q.pid?`<small>${pl?nb(cut(q.name,44)):one(q)?'chưa rõ loại':'viên nhiều chất'}</small>`:''}</span><span aria-hidden="true">${k===q?'✓':''}</span></button>`}).join('')}</div></td></tr>`:'')};
  return`<div class="scr"><table class="${hi?'dim':''}"><thead><tr><td></td>${cs.map(x=>`<th scope="col" class="${x===hi?'hi':''}"><div>${C[x][0]}</div></th>`).join('')}</tr></thead><tbody>${s.map(row).join('')}</tbody></table></div>
   <div class="leg">${OR.filter(t=>has.some(p=>p[2]===t)).map(t=>`<div>${t==='no'?'<span class="k k0" aria-hidden="true"></span>':K(t)}<span><b>${cap(T[t][1])}</b>: ${T[t][5]}</span></div>`).join('')}${has.some(p=>off(p[0],p[1]))?`<div>${K('khang',1)}<span><b>Viền cam</b>: bạn đã đánh dấu tách, hoặc hai chất nằm chung một viên</span></div>`:''}</div>`}

/* ---------- Xếp buổi để các món kháng nhau không trùng ---------- */
const clash=(i,j)=>i.id!==j.id&&Object.keys(i.ing).some(x=>Object.keys(j.ing).some(y=>x!==y&&kind(x,y)==='khang'));
const near=(a,b)=>a===b||(a+b==='sm'||a+b==='ms');
function plan(){
  const slot=new Map();for(const i of IT.filter(one))slot.set(i,P[Object.values(i.ing)[0]][3]);
  for(const i of IT.filter(i=>!one(i))){let best=null;
    for(const k of [i.ing.Ca?'a':'t','a','t','m']){let n=0;for(const[j,s]of slot)if(near(k,s)&&clash(i,j))n++;if(!best||n<best[1])best=[k,n]}
    slot.set(i,best[0])}
  const o={s:[],m:[],a:[],t:[],n:[]},bad=[],l=[...slot];
  for(const[i,s]of l){const n=label(i);if(!o[s].includes(n))o[s].push(n)}
  l.forEach(([i,s],p)=>l.slice(p+1).forEach(([j,q])=>{if(near(s,q)&&clash(i,j))bad.push([label(i),label(j)])}));
  return{o,bad}}

/* ---------- Vẽ ---------- */
function maxTable(){
  const ks=Object.keys(NUTR).filter(k=>NUTR[k].ul||EF[k]);
  return`<table class="mxt"><tr><th>Chất</th><th>Châu Âu (EFSA)</th><th>Mỹ (NIH)</th></tr>${ks.map(k=>`<tr><td>${esc(NUTR[k].n)}</td><td>${EF[k]?`${EF[k].ul} ${NUTR[k].u}`:'chưa đặt'}</td><td>${NUTR[k].ul?`${NUTR[k].ul} ${NUTR[k].u}`:'chưa đặt'}</td></tr>`).join('')}</table>
   <div class="mute" style="margin-top:6px">Mức cho người lớn, chỉ để tra. Sắt và mangan của EFSA là mức an toàn. Niacin của EFSA là dạng nicotinic acid. Canxi trên 50 tuổi theo NIH là 2000 mg. Magie chỉ tính phần từ viên uống.</div>`}
function draw(){
  if(!Q('#sd-map'))return;
  TINY=[];IT=items(who(),TINY);OTH=others(who());
  if(hi&&!src(hi).length)hi='';if(opn&&src(opn).length<2)opn='';
  const nd=need(),ps=pairs(),gy=ps.filter(p=>p[2]==='no').length,ex=st(who()).ex;
  Q('#sd-stat').innerHTML=ps.length?`<b>${nd.length}</b><div><strong>${nd.length?'cặp kháng nhau cần tách':'cặp kháng nhau còn phải tách'}</strong><span class="mute">${gy?`Còn ${gy} cặp chưa tra.`:'Các cặp đều đã tra.'}</span></div>`:'<div><strong>Thêm từ hai món trở lên</strong><span class="mute">để xem món nào kháng, món nào hỗ trợ nhau.</span></div>';
  Q('#sd-map').innerHTML=grid();
  Q('#sd-note').innerHTML=(OTH.length?`<details class="panel" style="margin-top:4px"><summary>${OTH.length} chất đang dùng chưa có trong sơ đồ</summary><div class="mute" style="margin-top:6px">App chưa tra các chất này nên chưa biết có kháng với món nào không: ${OTH.map(esc).join(', ')}.</div></details>`:'')+(TINY.length?`<div class="mute">Bỏ qua vì lượng nhỏ: ${TINY.map(esc).join('; ')}.</div>`:'');
  Q('#sd-todo').innerHTML=nd.map(([a,b])=>`<button class="it" data-a="${a}" data-b="${b}">${K('khang')}<span><b>${nm(a)} và ${nml(b)}</b><span class="mute">${R[key(a,b)][2]}</span></span></button>`).join('')||'<div>Không có việc nào.</div>';
  const pl=plan();
  Q('#sd-slots').innerHTML=Object.keys(SL).map(k=>pl.o[k].length?`<div class="slt"><b>${SL[k][0]}</b> <span class="mute">${SL[k][1]}</span><div>${pl.o[k].map(nb).join(', ')}</div></div>`:'').join('')+pl.bad.map(([a,b])=>`<div class="slt"><b>Chưa xếp tách được:</b> ${nb(a)} và ${nb(low(b))}. Hai món này nên uống cách nhau khoảng 2 giờ.</div>`).join('')+`<div class="mute" style="margin-top:8px">${IT.length?'Gợi ý xếp buổi để các món kháng nhau không trùng giờ. Không có nhắc giờ, không cần tích.':'Thêm món đang dùng để xem gợi ý.'}</div>`;
  const chip=(at_,on,t)=>`<button ${at_} class="${on?'on':''}" aria-pressed="${on}">${on?'✓ ':'+ '}${nb(t)}</button>`;
  Q('#sd-pick').innerHTML=(S.products.length?`<div class="gr">Trong Tủ TPCN</div><div class="pick">${S.products.map(p=>chip(`data-p="${esc(p.id)}"`,isUsing(who(),p.id),p.name)).join('')}</div>`:'')+
   GR.map(([n,l])=>`<div class="gr">${n}</div><div class="pick">${l.map(k=>chip(`data-k="${k}"`,ex.includes(k),P[k][1])).join('')}</div>`).join('')}
function page(){
  close();const w=who(),l=people(),m=byId(S.members,w);
  const ah=m?activePlans(w,today()).flatMap(p=>allergyHits(byId(S.products,p.productId),[m]).map(h=>[pname(p.productId),h])):[];
  view('Sơ đồ','món đang dùng',`<div class="sd" id="sd">
   ${l.length>1?`<div class="chips">${l.map(x=>`<button class="${x.id===w?'on':''}" data-w="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>`:''}
   ${ah.length?`<div class="note" style="margin-bottom:10px"><b>⚠ Dị ứng đã ghi trong hồ sơ</b>${ah.map(([n,h])=>`<div>${esc(n)}: nhãn ${h.tier==='chac'?'có nhắc tới':'có thể liên quan'} ${esc(h.f.n.toLowerCase())}.</div>`).join('')}</div>`:''}
   <div class="mute"><b>Bấm tên</b> để chọn loại. <b>Bấm biểu tượng</b> để xem hai món đó với nhau thế nào.</div>
   <div class="panel stat" id="sd-stat" aria-live="polite"></div>
   <div class="panel" id="sd-map"></div><div id="sd-note"></div>
   <h2>Việc cần làm</h2><div class="panel" id="sd-todo" style="margin-top:0"></div>
   <h2>Nên uống lúc nào</h2><div class="panel" id="sd-slots" style="margin-top:0"></div>
   <h2>Thêm hoặc bỏ sản phẩm</h2><div class="mute">Bấm để thêm hoặc bỏ, sơ đồ ở trên đổi theo ngay.</div><div id="sd-pick"></div>
   <details class="panel"><summary>Mức tối đa mỗi ngày của từng chất</summary>${maxTable()}</details>
   ${backupDue()?backupCard():''}
   <div class="mute" style="margin-top:14px">Thông tin để tham khảo, không thay lời bác sĩ hay dược sĩ. Đang dùng thuốc thì hỏi họ trước, sơ đồ này không xét thuốc.</div></div>`);
  draw()}

/* ---------- Mở, đóng bảng thông tin ---------- */
function sheet(){let e=Q('#sd-sheet');if(!e){e=document.createElement('div');e.id='sd-sheet';e.className='sdx';e.setAttribute('role','dialog');e.setAttribute('aria-label','Chi tiết');document.body.appendChild(e);const y=document.createElement('div');y.id='sd-say';y.setAttribute('role','status');document.body.appendChild(y)}return e}
const isOpen=()=>!!cur;
function open(a,b){
  const o=subs();if(o.indexOf(a)<o.indexOf(b))[a,b]=[b,a];
  const q=key(a,b),t=kind(a,b),d=st(who()).sep[q],was=isOpen(),e=sheet(),v=Q('#view');cur=a+'>'+b;
  e.innerHTML=`<button class="x" data-do="x" aria-label="Đóng">×</button><h3>${nm(a)} và ${nml(b)}</h3>${tell(a,b)}${t==='khang'&&canSplit(a,b)?`<button class="big ${d?'':'main'}" data-do="${d?'unsep':'sep'}" data-q="${q}">${d?'Bỏ đánh dấu':'Tôi sẽ uống tách ra'}</button>`:''}`;
  e.classList.add('on');e.scrollTop=0;Q('#sd').classList.add('open');draw();
  // Giữ ô vừa bấm nằm trên bảng thông tin, đóng bảng thì trả về chỗ cũ
  const c=Q('#sd td .sel').getBoundingClientRect(),y=innerHeight-e.offsetHeight,tp=v.getBoundingClientRect().top;
  if(c.bottom>y-10||c.top<tp){if(bk===null)bk=v.scrollTop;v.scrollTop+=c.bottom-y+24;to=v.scrollTop}
  // Nút Back của điện thoại đóng bảng trước, không thoát app
  if(!was)try{history.pushState({...(history.state||{}),d:((history.state||{}).d||0)+1,sd:1},'')}catch(x){}
  e.querySelector('.x').focus({preventScroll:true})}
function close(){const c=cur.split('>');cur='';const e=Q('#sd-sheet');if(e)e.classList.remove('on');const r=Q('#sd'),v=Q('#view');if(r)r.classList.remove('open');if(r&&bk!==null&&Math.abs(v.scrollTop-to)<3)v.scrollTop=bk;bk=null;return c}
function hide(){const[a,b]=close();draw();const e=b&&Q(`#sd td [data-a=${a}][data-b=${b}]`);if(e)e.focus({preventScroll:true})}
function shut(){if(!isOpen())return;hide();if(history.state&&history.state.sd){skip=1;history.back()}}
/* Gọi từ popstate của app. Trả về true nếu lần Back này chỉ để đóng bảng */
function pop(){if(skip){skip=0;return true}if(isOpen()){hide();return true}return false}
let tm;const say=t=>{sheet();const e=Q('#sd-say');e.textContent=t;e.style.display='block';clearTimeout(tm);tm=setTimeout(()=>e.style.display='none',3000)};
document.addEventListener('click',ev=>{
  const t=ev.target.closest('#sd button,#sd-sheet button');if(!t)return;const d=t.dataset,w=who(),o=st(w);
  if(d.do){if(d.do==='sep')o.sep[d.q]=1;if(d.do==='unsep')delete o.sep[d.q];shut();if(d.q){save();say(d.do==='sep'?'Đã đánh dấu uống tách ra.':'Đã bỏ đánh dấu.')}return}
  if(d.w){S.settings={...(S.settings||{}),sdWho:d.w};hi=opn='';save();page();return}
  if(d.p||d.k){let on,n;
    if(d.p){on=!isUsing(w,d.p);setUsing(w,d.p,on);n=pname(d.p)}
    else{on=!o.ex.includes(d.k);o.ex=on?[...o.ex,d.k]:o.ex.filter(k=>k!==d.k);n=low(P[d.k][1])}
    save();shut();draw();const f=Q(d.p?`#sd [data-p="${CSS.escape(d.p)}"]`:`#sd [data-k=${d.k}]`);if(f)f.focus({preventScroll:true});say(`${on?'Đã thêm':'Đã bỏ'} ${n}.`);return}
  if(d.x||d.r){const x=d.x||d.n;if(d.r){o.ch[x]=d.r;hi=x;opn='';save()}else if(src(x).length>1){opn=opn===x?'':x;hi=''}else{hi=hi===x?'':x;opn=''}
    shut();draw();Q(`#sd .nm[data-x=${x}]`).focus({preventScroll:true});return}
  if(d.a)cur===d.a+'>'+d.b?shut():open(d.a,d.b)});
addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
addEventListener('resize',()=>{if(tab==='today')draw()});
const extras=mid=>(((S.sodo||{})[mid]||{}).ex||[]).filter(k=>P[k]).map(k=>P[k][1]);
return{page,close,pop,extras,items,plan,R,P,C,kind,parse}})();
