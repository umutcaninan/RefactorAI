export interface Issue {
  severity: "CRITICAL" | "WARNING" | "SUGGESTION";
  title: string;
  description: string;
  lineStart: number;
  lineEnd: number;
  codeSnippet: string;
  fix: string;
}

export interface AnalysisResult {
  score: number;
  language: string;
  summary: string;
  issues: Issue[];
  improvedCode: string;
  explanation: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export interface CodeTemplate {
  id: string;
  title: string;
  language: string;
  description: string;
  code: string;
}

export const CODE_TEMPLATES: CodeTemplate[] = [
  {
    id: "js-infinity",
    title: "JavaScript: Sonsuz Döngü & Duraksama",
    language: "javascript",
    description: "React useEffect içinde infinite loop'a giren ve state'i kilitleyen yaygın bir hata örneği.",
    code: `import React, { useState, useEffect } from 'react';

export default function UserList() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // useEffect bağımlılık dizisi verilmediği için her renderda yeniden çalışır
  // setUsers tetiklendikçe sonsuza dek API çağrısı yapacaktır
  useEffect(() => {
    fetch('https://jsonplaceholder.typicode.com/users')
      .then(res => res.json())
      .then(data => {
        setUsers(data);
        setLoading(false);
      });
  });

  return (
    <div>
      <h3>Kullanıcılar ({users.length})</h3>
      {loading ? <p>Yükleniyor...</p> : (
        <ul>
          {users.map(u => <li key={u.id}>{u.name}</li>)}
        </ul>
      )}
    </div>
  );
}`
  },
  {
    id: "python-sql-inject",
    title: "Python: SQL Injection & Güvenlik Açığı",
    language: "python",
    description: "Kullanıcı girdisini direkt tırnaklarla birleştirerek SQL sorgusuna ekleyen güvensiz yapı.",
    code: `import sqlite3

def get_user_profile(user_id, user_input_role):
    conn = sqlite3.connect('database.db')
    cursor = conn.cursor()
    
    # KRİTİK GÜVENLİK AÇIĞI: f-string veya dize birleştirme ile SQL injection
    query = f"SELECT id, username, email, role FROM users WHERE id = {user_id} AND status = 'active' AND role = '" + user_input_role + "'"
    
    cursor.execute(query)
    user = cursor.fetchone()
    
    # Bağlantıyı kapatmayı unuttuk (Kaynak Sızıntısı)
    return user
`
  },
  {
    id: "cpp-mem-leak",
    title: "C++: Bellek Sızıntısı & Pointer Hatası",
    language: "cpp",
    description: "Dinamik bellek tahsis edip serbest bırakmayan ve geçersiz pointer kullanan C++ kodu.",
    code: `#include <iostream>
#include <string>

class Student {
public:
    std::string name;
    int* grades;
    
    Student(std::string n, int count) {
        name = n;
        // Heap bellek ayırıyoruz
        grades = new int[count];
        for(int i = 0; i < count; i++) {
            grades[i] = 100;
        }
    }
    
    // Yıkıcı (Destructor) tanımlanmadığı için 'grades' dizisi silinmeyecek ve bellek sızacak!
};

void processStudent() {
    Student* s = new Student("Ali", 5);
    std::cout << "Öğrenci Adı: " << s->name << std::endl;
    
    // s pointer'ını siliyoruz ancak diziyi değil ve sonrasında sızdırıyoruz
    delete s;
    
    // Dangling Pointer (Boşta Kalan Pointer) Hatası:
    // Silinmiş olan hafıza alanına erişmeye çalışıyoruz!
    std::cout << "İlk Notu: " << s->grades[0] << std::endl;
}
`
  },
  {
    id: "js-callback-hell",
    title: "JS: Callback Hell & Hata Yakalama Eksikliği",
    language: "javascript",
    description: "Asenkron işlemleri çirkin iç içe callback'lerle yapmaya çalışan eski tip, hataya açık kod.",
    code: `const fs = require('fs');

function processUserData(filePath, callback) {
  // Callback cehennemi ve eksik hata kontrolü
  fs.readFile(filePath, 'utf8', function(err, data) {
    if (err) {
      callback(err);
    } else {
      const parsed = JSON.parse(data); // Hata fırlatabilir, try-catch yok!
      
      const userId = parsed.userId;
      fs.readFile('./users/' + userId + '.json', 'utf8', function(err2, userDetails) {
        // Hata kontrolü unutuldu ya da yanlış yapıldı
        const user = JSON.parse(userDetails);
        
        fs.writeFile('./logs/access.log', 'Processed ' + user.name, function(err3) {
          callback(null, user);
        });
      });
    }
  });
}`
  }
];
