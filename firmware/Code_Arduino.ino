#include <stdint.h>
#include <DFRobot_DHT11.h>


#define DHT11_PIN 9
#define LDR_PIN 14 // A0
#define BUZZER_PIN 10

#define OFF 0
#define ON 1

// déclaration des objets
DFRobot_DHT11 DHT;

// prototypes de fonctions
void inline get_Temp_Hum(void);
void inline get_light_flux(void);
void Send_Data(void);
void inline Command_Buzzer(void);

// déclaration pour la mesure de temp et humi
#define PERIOD_MEAS 60*1000
unsigned int32_t Period_Meas = 0;

// déclaration pour la mesure de luminiosité
#define PERIOD_MEAS_LU 60*1000
#define V_OBSCURITE 3
#define V_LUMIERE 2
unsigned int32_t Period_Meas_Lu = 0;

// buffer d'envoi de données
unsigned char sending[8] = {0xAA, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00};
char receive = 5;

// déclaration d'une structure pour stocker les données
struct{
 double temp = 0.0;
 double humi = 0.0;
 double light_flux = 0.0;
 int8_t stateBuzzer = OFF;
}data;


// déclaration des seuils pour l'alarme
double Threshold_Temp_min = 0;
double Threshold_Temp_max = 200;
double Threshold_light_min = 200;


void setup(){
  pinMode(DHT11_PIN, INPUT);
  pinMode(LDR_PIN, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  digitalWrite(BUZZER_PIN, LOW);
  Serial.begin(115200);
}


void loop(){
    get_Temp_Hum();
    get_light_flux();
    Command_Buzzer();
    Send_Data();
}


void inline get_Temp_Hum(void){
  if((millis()-Period_Meas)>=PERIOD_MEAS){
    DHT.read(DHT11_PIN);
    data.temp = (double)DHT.temperature;
    data.humi = (double)DHT.humidity;
    Period_Meas = millis();
  }
}

void inline get_light_flux(void){
  if((millis()-Period_Meas_Lu)>=PERIOD_MEAS_LU){
    int V_mesure = analogRead(LDR_PIN);
    double rate = (double)(((V_OBSCURITE-V_mesure)/(V_OBSCURITE-V_LUMIERE))*100.0);
    if (rate <= 0.0) rate = (double)0;
    if (rate >= 100.0) rate = (double)100.0;

    data.light_flux = (double)rate;
    Period_Meas_Lu = millis();
  }
}

void inline Command_Buzzer(void){
    if(data.temp >= Threshold_Temp_max | data.temp <= Threshold_Temp_min | data.light_flux <= Threshold_light_min){
        digitalWrite(BUZZER_PIN, HIGH);
        data.stateBuzzer = ON;
    }
    else {
        digitalWrite(BUZZER_PIN, HIGH); 
        data.stateBuzzer = OFF;
    }
}

void Send_Data(void){
  int t = data.temp*100;
  int h = data.humi*100;
  int l = data.light_flux*100;
  int s = data.stateBuzzer;
  sending[1] = highByte(t);
  sending[2] = lowByte(t);
  sending[3] = highByte(h);
  sending[4] = lowByte(h);
  sending[5] = highByte(l);
  sending[6] = lowByte(l);
  sending[7] = lowByte(s);
  Serial.write(sending, 8);
}